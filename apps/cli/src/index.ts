#!/usr/bin/env node
// Admin command line: `node apps/cli/src/index.ts <command> [options]`
import { createRuntime } from '#core/bootstrap.ts';
import { migrate } from '#core/db/index.ts';
import { seedTaxonomy } from '#core/seed.ts';
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { createUrlImport, createUploadImport, createSitemapImport, getImport, listImports } from '#core/services/imports.ts';
import { queueStats } from '#core/queue/index.ts';
import { aiStatus, reanalyseReference } from '#core/services/analysis.ts';
import { Worker } from '#core/worker.ts';
import { createApiKey, createUser } from '#core/services/auth.ts';

function flag(rest: string[], name: string): string | undefined {
  const i = rest.indexOf(name);
  return i >= 0 ? rest[i + 1] : undefined;
}
function importOpts(rest: string[]) {
  return {
    engine: rest.includes('--static') ? 'static' : rest.includes('--browser') ? 'browser' : 'auto',
    maxPages: Number(flag(rest, '--pages') ?? 5),
    is_sample: rest.includes('--sample'),
    allow_duplicate: rest.includes('--allow-duplicate'),
  };
}

const HELP = `Design Intelligence Library CLI

  migrate                 Apply database migrations
  seed [--overwrite]      Load the starter taxonomy (inserts missing rows; --overwrite resets them)
  import <url>            Queue a URL import  [--static|--browser] [--pages N] [--sample] [--allow-duplicate]
  import-sitemap <url>    Queue a sitemap import (same options, plus --limit N)
  upload <file>           Queue an upload: HTML, ZIP of a static site, PNG/JPEG/WebP screenshot or PDF
  imports                 List recent imports
  import-status <id>      Show an import's stages
  work [--once]           Run the worker (--once: run ready jobs, then exit)
  jobs                    Show queue counts
  analyse <REF> [--no-review]  Queue analysis again for a reference
  ai-status               Show the AI provider settings in effect (never the key)
  create-user <email> --name N --role reader|curator|admin   Create a sign-in (reads the password from DIL_NEW_PASSWORD)
  create-key <name> --role reader|agent|curator|admin   Create an API key (printed once)
  help                    Show this help
`;

async function main(argv: string[]) {
  const [cmd, ...rest] = argv;
  if (!cmd || cmd === 'help' || cmd === '--help') { process.stdout.write(HELP); return; }
  const rt = createRuntime();
  try {
    switch (cmd) {
      case 'migrate': {
        const applied = await migrate(rt.db, (m) => console.log(m));
        console.log(applied.length ? `Applied ${applied.length} migration(s)` : 'Database is up to date');
        break;
      }
      case 'seed': {
        const r = await seedTaxonomy(rt.ctx(), { overwrite: rest.includes('--overwrite') });
        console.log(`Seeded ${r.worlds} worlds, ${r.terms} terms, ${r.knowledge} knowledge entries (${r.skipped} already present, mode ${r.mode})`);
        break;
      }
      case 'import': {
        const r = await createUrlImport(rt.ctx(), { url: rest[0], options: importOpts(rest) });
        console.log(`Queued import ${r.id}`);
        break;
      }
      case 'import-sitemap': {
        const r = await createSitemapImport(rt.ctx(), { url: rest[0], limit: Number(flag(rest, '--limit') ?? 20), options: importOpts(rest) });
        console.log(`Queued sitemap import ${r.id}`);
        break;
      }
      case 'upload': {
        const body = await readFile(rest[0]);
        const r = await createUploadImport(rt.ctx(), { filename: basename(rest[0]), body }, importOpts(rest));
        console.log(`Queued upload ${r.id}`);
        break;
      }
      case 'imports': {
        const r = await listImports(rt.ctx(), { limit: 20 });
        for (const i of r.items) console.log(`${i.id}  ${i.method.padEnd(8)} ${i.status.padEnd(10)} ${i.reference_id ?? '-'}  ${i.input?.url ?? i.input?.filename ?? ''}`);
        console.log(`${r.total} top-level imports`);
        break;
      }
      case 'import-status': {
        const r = await getImport(rt.ctx(), rest[0]);
        console.log(`${r.id} ${r.method} ${r.status}${r.error ? ` (${r.error.code}: ${r.error.message})` : ''}`);
        for (const st of r.stages) console.log(`  ${String(st.ordinal + 1).padStart(2)}. ${st.stage.padEnd(18)} ${st.status}${st.error ? `  ${st.error.message}` : ''}`);
        if (r.reference) console.log(`Reference ${r.reference.id}: ${r.reference.title} (${r.reference.status})`);
        if (r.children.length) console.log(`Children: ${JSON.stringify(r.child_summary)}`);
        break;
      }
      case 'work': {
        const w = new Worker(rt.ctx());
        if (rest.includes('--once')) {
          console.log(`Ran ${await w.drain()} job(s)`);
          await w.stop();
          break;
        }
        await w.start();
        await new Promise<void>((resolve) => {
          const stop = () => { void w.stop().then(resolve); };
          process.once('SIGINT', stop);
          process.once('SIGTERM', stop);
        });
        break;
      }
      case 'jobs':
        console.log(await queueStats(rt.db));
        break;
      case 'analyse': {
        const r = await reanalyseReference(rt.ctx(), rest[0], { review: !rest.includes('--no-review') });
        console.log(`Queued analysis for ${r.reference_id} (job ${r.job_id})`);
        break;
      }
      case 'ai-status':
        console.log(JSON.stringify(aiStatus(rt.ctx()), null, 2));
        break;
      case 'create-user': {
        const password = process.env.DIL_NEW_PASSWORD;
        if (!password) throw new Error('Set DIL_NEW_PASSWORD for this one command; the password is never taken as an argument');
        const u = await createUser(rt.ctx(), { email: rest[0], name: flag(rest, '--name') ?? rest[0], role: flag(rest, '--role') ?? 'admin', password });
        console.log(`Created ${u.role} ${u.email} (${u.id})`);
        break;
      }
      case 'create-key': {
        const k = await createApiKey(rt.ctx(), { name: rest[0], role: flag(rest, '--role') ?? 'agent' });
        console.log(`Created ${k.role} key ${k.prefix} for "${k.name}". It is shown only once:\n${k.key}`);
        break;
      }
      default:
        process.stderr.write(`Unknown command: ${cmd}\n\n${HELP}`);
        process.exitCode = 2;
    }
  } finally {
    await rt.close();
  }
}

main(process.argv.slice(2)).catch((e) => {
  console.error(e?.message ?? e);
  process.exitCode = 1;
});
