import { createRuntime, runMigrations } from '#core/bootstrap.ts';
import { Worker } from '#core/worker.ts';
import { ensureKitStyles } from '#core/services/recreated.ts';
import { buildServer } from './server.ts';
import { fillLinkPreviews, fillStyleNotes, GallerySyncBusy, syncGalleryPicks } from '#core/services/discover.ts';
import { applyPremiumFilter } from '#core/services/discoverQuality.ts';
import { addReferenceSet } from '#core/services/referenceSets.ts';

/**
 * Starts the REST API. Settings come from the environment (see .env.example).
 * On a host that sets PORT (Render, Railway, Fly) it listens on all interfaces unless DIL_API_HOST says otherwise.
 * With DIL_INLINE_WORKER=true the job worker runs in this process too, for hosts with no free worker service.
 * Nothing here has to survive a restart: sessions, jobs and files live in Postgres and storage.
 */
const rt = createRuntime();
await runMigrations(rt, (m) => console.log(m));
// Kit components draw unstyled until their kit's stylesheet is stored; fill that gap on every start.
try {
  for (const r of await ensureKitStyles(rt.ctx())) console.log(`kit styles ${r.kit}: stylesheet ${r.stylesheet}, ${r.linked} components linked`);
} catch (e) {
  console.error('kit styles: skipped', e instanceof Error ? e.message : e);
}
const app = await buildServer(rt, { logger: true });
const port = Number(process.env.DIL_API_PORT ?? process.env.PORT ?? 8080);
const host = process.env.DIL_API_HOST ?? (process.env.PORT ? '0.0.0.0' : '127.0.0.1');
await app.listen({ port, host });

// Discover's listed gallery picks go live by themselves (the owner asked for no review step on
// reference cards). Runs after the server is up, so a slow site never delays start-up.
if ((process.env.DIL_DISCOVER_SYNC ?? 'true') !== 'false') {
  void (async () => {
    try {
      // The Premium section's own components: added once as drafts for review; a second run skips them.
      try {
        const p = await addReferenceSet(rt.ctx(), 'premium-motion', { shoot: false });
        console.log(`premium set: ${p.components.created.length} added, ${p.components.existing.length} already there, ${p.components.failed.length} failed`);
      } catch (e) { console.error('premium set: skipped', e instanceof Error ? e.message : e); }
      // During a deploy the old server may still be adding picks; wait for it rather than add sites twice.
      let runs: Awaited<ReturnType<typeof syncGalleryPicks>> = [];
      for (let attempt = 1; ; attempt++) {
        try { runs = await syncGalleryPicks(rt.ctx()); break; } catch (e) {
          if (!(e instanceof GallerySyncBusy) || attempt >= 25) throw e;
          await new Promise((r) => setTimeout(r, 60_000));
        }
      }
      for (const r of runs) {
        console.log(`discover ${r.gallery}: ${r.created.length} added, ${r.approved.length} approved, ${r.existing.length} already there, ${r.failed.length} failed`);
      }
      console.log(`discover previews: ${await fillLinkPreviews(rt.ctx())} checked`);
      // The owner's premium filter: hide (archive) dead cards, and older or builder-hosted ones that also look weak.
      if ((process.env.DIL_DISCOVER_FILTER ?? 'true') !== 'false') {
        const f = await applyPremiumFilter(rt.ctx());
        console.log(`discover premium filter: ${f.archived_total} hidden, ${f.kept} kept, ${f.not_checked_yet} not checked yet`);
      }
      // Style notes for agents and people: read each live card's page once, a few at a time.
      console.log(`discover style notes: ${await fillStyleNotes(rt.ctx())} written`);
    } catch (e) {
      console.error('discover sync: skipped', e instanceof Error ? e.message : e);
    }
  })();
}

const inline = (process.env.DIL_INLINE_WORKER ?? 'false') === 'true';
const worker = inline ? new Worker(rt.ctx()) : null;
if (worker) await worker.start();

let stopping = false;
async function shutdown(signal: string) {
  if (stopping) return;
  stopping = true;
  app.log.info(`${signal}: closing`);
  await app.close();
  if (worker) await worker.stop();
  await rt.close();
  process.exit(0);
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
