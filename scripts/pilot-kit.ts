// Copies a source kit's pilot list into the configured database as drafts waiting for review.
// The kit is read from a local checkout you made yourself; nothing here fetches from the web.
//   node scripts/pilot-kit.ts hyperui /path/to/hyperui-checkout [--no-previews] [--limit N]
import { readdir, readFile, lstat } from 'node:fs/promises';
import path from 'node:path';
import { createRuntime, runMigrations } from '#core/bootstrap.ts';
import { seedTaxonomy } from '#core/seed.ts';
import { runKitPilot } from '#core/services/recreated.ts';
import { closeBrowser } from '#core/capture/browser.ts';

const [kit, dir] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!kit || !dir) { console.error('Usage: node scripts/pilot-kit.ts <kit> <checkout-dir> [--no-previews] [--limit N]'); process.exit(2); }
const li = process.argv.indexOf('--limit');
const limit = li > 0 ? Number(process.argv[li + 1]) : undefined;

async function read(root: string): Promise<Map<string, Buffer>> {
  const out = new Map<string, Buffer>();
  const walk = async (d: string, rel: string) => {
    for (const e of await readdir(d, { withFileTypes: true })) {
      if (e.name === '.git' || e.name === 'node_modules') continue;
      const abs = path.join(d, e.name), r = rel ? `${rel}/${e.name}` : e.name;
      const st = await lstat(abs);
      if (st.isSymbolicLink()) continue;
      if (st.isDirectory()) await walk(abs, r);
      else if (st.isFile() && st.size < 5_000_000) out.set(r, await readFile(abs));
    }
  };
  await walk(root, '');
  return out;
}

const rt = createRuntime();
await runMigrations(rt, () => {});
await seedTaxonomy(rt.ctx());
const run = await runKitPilot(rt.ctx(), kit, await read(dir), { shoot: !process.argv.includes('--no-previews'), limit });
console.log(JSON.stringify(run, null, 2));
await closeBrowser();
await rt.close();
