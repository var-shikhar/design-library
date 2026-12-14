#!/usr/bin/env node
// Admin command line: `node apps/cli/src/index.ts <command> [options]`
import { createRuntime } from '#core/bootstrap.ts';
import { migrate } from '#core/db/index.ts';
import { seedTaxonomy } from '#core/seed.ts';

const HELP = `Design Intelligence Library CLI

  migrate                 Apply database migrations
  seed [--overwrite]      Load the starter taxonomy (inserts missing rows; --overwrite resets them)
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
