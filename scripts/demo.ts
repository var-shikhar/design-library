// Loads the fictional fixture sites into the configured database as clearly labelled SAMPLE data,
// so the portal and agents have something to show. Captures only 127.0.0.1 fixtures, never the web.
//   DIL_ALLOW_PRIVATE_HOSTS=127.0.0.1 node scripts/demo.ts [--approve]
import { createRuntime } from '#core/bootstrap.ts';
import { migrate } from '#core/db/index.ts';
import { seedTaxonomy } from '#core/seed.ts';
import { Worker } from '#core/worker.ts';
import { createUrlImport, getImport } from '#core/services/imports.ts';
import { review } from '#core/services/curation.ts';
import { startFixtureServer } from '../tests/helpers/fixtures.ts';
import { closeBrowser } from '#core/capture/browser.ts';

const SITES = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const approve = process.argv.includes('--approve');
const rt = createRuntime();
if (!rt.config.security.allowPrivateHosts.includes('127.0.0.1')) {
  console.error('Set DIL_ALLOW_PRIVATE_HOSTS=127.0.0.1 for this command so the local fixture sites can be captured.');
  process.exit(2);
}
await migrate(rt.db, () => {});
await seedTaxonomy(rt.ctx());
const ctx = rt.ctx();
for (const site of SITES.length ? SITES : ['halden-rowe']) {
  const srv = await startFixtureServer(site);
  try {
    const created = await createUrlImport(ctx, { url: `${srv.url}/`, options: { maxPages: 3, is_sample: true, title: `${site} (sample)`, rights: { permission_status: 'sample' }, allow_duplicate: true } });
    await new Worker(ctx, { log: () => {} }).drain();
    const imp = await getImport(ctx, created.id);
    console.log(`${site}: import ${imp.status}${imp.reference ? `, reference ${imp.reference.id}` : ''}`);
    if (approve && imp.reference) {
      await review(ctx, 'reference', imp.reference.id, 'approve', 'Sample data approved by the demo script');
      const comps = (await rt.db.query(`SELECT id FROM components WHERE reference_id=$1 AND status='pending_review'`, [imp.reference.id])).rows;
      for (const c of comps.slice(0, -1)) await review(ctx, 'component', c.id, 'approve', 'Sample data approved by the demo script');
      console.log(`  approved the reference and ${Math.max(comps.length - 1, 0)} of ${comps.length} components; one stays in review to show the queue`);
    }
  } finally { await srv.close(); }
}
await closeBrowser();
await rt.close();
