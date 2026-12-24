import { timingSafeEqual } from 'node:crypto';
import { readdir } from 'node:fs/promises';
import { z } from 'zod';
import type { Ctx } from '../context.ts';
import { audit, LIBRARY, requireOwner } from '../context.ts';
import { many, one } from '../db/index.ts';
import { DilError } from '../errors.ts';
import { queueStats, releaseStale } from '../queue/index.ts';
import { seedTaxonomy } from '../seed.ts';
import { addReferenceSet } from './referenceSets.ts';
import { runKitPilot, runUiversePilot } from './recreated.ts';
import { UIVERSE, UIVERSE_PILOT } from '../recreate/uiverse.ts';
import { SOURCE_KITS } from '../recreate/sources.ts';
import { GALLERY_PICK_COUNT } from '../recreate/galleries.ts';
import { syncGalleryPicks } from './discover.ts';
import { email, hashPassword, passwordSchema, setMembership } from './auth.ts';

/**
 * Owner maintenance from the browser. The list of actions is fixed in code: there is no way to run a
 * script or a shell command through the API, because one stolen session would then own the server.
 * Every action needs the owner, a typed confirmation that matches its name, and is written to the audit log.
 */
export interface OpsHooks {
  migrate: () => Promise<string[]>;
  /** Reads a source kit's repository into memory (a shallow clone; nothing in it is built or run). */
  loadKit?: (repository: string, files?: string[]) => Promise<Map<string, Buffer>>;
}

export const OPS = [
  { name: 'migrate', label: 'Apply database migrations', detail: 'Runs any migrations that have not run yet. The service also does this on every start.' },
  { name: 'seed', label: 'Load the starter library', detail: 'Adds the 16 design worlds, the taxonomy and the knowledge entries that are missing. Rows that already exist are left as they are.' },
  { name: 'release-stuck-jobs', label: 'Release stuck jobs', detail: 'Puts jobs that have been running for over 15 minutes back in the queue, for example after a restart.' },
  { name: 'add-showcase-references', label: 'Add the showcase reference set', detail: 'Adds 10 showcase websites from the Instagram reel as reference-only entries (name, link and notes, nothing copied) and 7 original components that use patterns seen on them, with lorem ipsum text. All wait in the review queue. Running it again skips what is already there.' },
  { name: 'copy-hyperui-pilot', label: 'Copy the HyperUI pilot', detail: 'Copies 20 HyperUI components (MIT licence) with placeholder text, pictures and logos. Each one waits in the review queue as a draft. Running it again skips the ones already copied, and saves the styles their live previews need.' },
  { name: 'copy-uiverse-pilot', label: 'Copy the Uiverse pilot', detail: `Copies ${UIVERSE_PILOT.length} plain HTML and CSS elements (buttons, toggles, checkboxes, inputs, loaders and more) from Uiverse.io's open repository (MIT licence), each with its author's credit and words replaced. It adds the categories they need first. Each one waits in the review queue as a draft. Running it again skips the ones already copied.` },
  { name: 'add-gallery-picks', label: 'Add the gallery picks to Discover', detail: `Adds the ${GALLERY_PICK_COUNT} websites we list from design galleries and our own search as their own Discover cards: each site's name, its own link, its genres and a credit (with a link to the gallery's review where there is one). Nothing is copied. They go live in Discover at once, with no review step. The site also does this by itself on every start. Running it again skips sites already in the library.` },
  { name: 'restore-archived-components', label: 'Restore the archived components', detail: 'Brings back the components archived when the component gallery was retired on 24 Dec 2026, each to the status it had before. The gallery page itself stays retired, so they show again in search, the API and the review queue only.' },
] as const;
export type OpName = (typeof OPS)[number]['name'];

const MIGRATIONS_DIR = new URL('../db/migrations/', import.meta.url);
let running: string | null = null;

/** What the owner needs to see before choosing an action. Settings are named, never their secret values. */
export async function opsStatus(ctx: Ctx) {
  requireOwner(ctx.actor);
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort();
  const applied = new Set((await many(ctx.db, 'SELECT name FROM schema_migrations').catch(() => [])).map((r: any) => r.name));
  const counts = await one(ctx.db, `SELECT
      (SELECT count(*)::int FROM design_worlds) AS worlds,
      (SELECT count(*)::int FROM taxonomy_terms) AS terms,
      (SELECT count(*)::int FROM knowledge_entries) AS knowledge,
      (SELECT count(*)::int FROM component_archive) AS archived_components`).catch(() => null);
  const c = ctx.config;
  return {
    actions: OPS,
    running,
    migrations: { applied: files.filter((f) => applied.has(f)), pending: files.filter((f) => !applied.has(f)) },
    library: counts,
    queue: await queueStats(ctx.db),
    settings: {
      inline_worker: (process.env.DIL_INLINE_WORKER ?? 'false') === 'true',
      storage: c.storage.driver,
      mail: c.mail.driver,
      signup: c.signup,
      ai: c.ai.provider,
      public_read: c.publicRead,
    },
  };
}

const opInput = z.object({ confirm: z.string().max(100) }).strict();

export async function runOp(ctx: Ctx, name: string, raw: unknown, hooks: OpsHooks) {
  requireOwner(ctx.actor);
  const op = OPS.find((o) => o.name === name);
  if (!op) throw new DilError('not_found', 'There is no such action', 404);
  const v = opInput.parse(raw ?? {});
  if (v.confirm !== op.name) throw new DilError('bad_request', `Type "${op.name}" to confirm`, 400);
  if (running) throw new DilError('conflict', `"${running}" is still running`, 409);
  running = op.name;
  const started = Date.now();
  try {
    let result: Record<string, unknown>;
    if (op.name === 'migrate') {
      const applied = await hooks.migrate();
      result = { applied, message: applied.length ? `Applied ${applied.length} migration(s)` : 'The database is up to date' };
    } else if (op.name === 'seed') {
      const r = await seedTaxonomy(ctx, { overwrite: false });
      result = { ...r, message: `Added ${r.worlds} worlds, ${r.terms} terms and ${r.knowledge} knowledge entries; ${r.skipped} were already there` };
    } else if (op.name === 'add-showcase-references') {
      const run = await addReferenceSet(ctx, 'showcase-reel');
      result = {
        references: run.references.created.length, components: run.components.created.length,
        already_there: run.references.existing.length + run.components.existing.length, failed: run.components.failed,
        message: `Added ${run.references.created.length} reference entries and ${run.components.created.length} original components${run.references.existing.length + run.components.existing.length ? `; ${run.references.existing.length + run.components.existing.length} were already there` : ''}${run.components.failed.length ? `; ${run.components.failed.length} failed` : ''}. They are in the review queue.`,
      };
    } else if (op.name === 'copy-hyperui-pilot') {
      if (!hooks.loadKit) throw new DilError('engine_unavailable', 'This server cannot read source kits', 503);
      const run = await runKitPilot(ctx, 'hyperui', await hooks.loadKit(SOURCE_KITS.hyperui!.repository));
      result = {
        created: run.created.length, already_there: run.existing.length, failed: run.failed,
        stylesheet: run.stylesheet,
        message: `Copied ${run.created.length} components as drafts${run.existing.length ? `; ${run.existing.length} were already there` : ''}${run.failed.length ? `; ${run.failed.length} failed` : ''}. They are in the review queue.${run.stylesheet === 'saved' ? ' Their styles are saved, so live previews show them.' : ''}`,
      };
    } else if (op.name === 'copy-uiverse-pilot') {
      if (!hooks.loadKit) throw new DilError('engine_unavailable', 'This server cannot read source kits', 503);
      const terms = await seedTaxonomy(ctx, { overwrite: false });
      const run = await runUiversePilot(ctx, await hooks.loadKit(UIVERSE.repository, UIVERSE_PILOT.map((p) => p.path)));
      result = {
        created: run.created.length, already_there: run.existing.length, failed: run.failed, new_terms: terms.terms,
        message: `Copied ${run.created.length} Uiverse elements as drafts${run.existing.length ? `; ${run.existing.length} were already there` : ''}${run.failed.length ? `; ${run.failed.length} failed` : ''}. They are in the review queue.`,
      };
    } else if (op.name === 'add-gallery-picks') {
      const runs = await syncGalleryPicks(ctx);
      const sum = (f: (r: (typeof runs)[number]) => number) => runs.reduce((n, r) => n + f(r), 0);
      const created = sum((r) => r.created.length), existing = sum((r) => r.existing.length), approved = sum((r) => r.approved.length);
      const failed = runs.flatMap((r) => r.failed);
      result = {
        created, already_there: existing, approved, failed,
        message: `Added ${created} Discover cards from ${runs.length} source${runs.length === 1 ? '' : 's'}${existing ? `; ${existing} were already there` : ''}${failed.length ? `; ${failed.length} failed` : ''}. ${approved} more are now live. Press "Check previews" to load their share images.`,
      };
    } else if (op.name === 'restore-archived-components') {
      const restored = await restoreArchivedComponents(ctx);
      result = { restored, message: restored ? `Restored ${restored} component(s) to their earlier status` : 'No archived components were waiting to be restored' };
    } else {
      const n = await releaseStale(ctx.db);
      result = { released: n, message: n ? `Released ${n} stuck job(s)` : 'No jobs were stuck' };
    }
    await audit(ctx.db, ctx.actor, `owner.op.${op.name}`, 'system', op.name, { ok: true, ms: Date.now() - started, ...result });
    return { ok: true, action: op.name, ...result };
  } catch (e) {
    await audit(ctx.db, ctx.actor, `owner.op.${op.name}`, 'system', op.name, { ok: false, ms: Date.now() - started, error: (e as Error).message?.slice(0, 300) });
    throw e;
  } finally {
    running = null;
  }
}

/**
 * Undoes migration 006: each component archived when the gallery was retired goes back to the status it had,
 * unless someone has changed it since. Its row in component_archive is then removed, so a second run does nothing.
 */
async function restoreArchivedComponents(ctx: Ctx): Promise<number> {
  const c = await ctx.db.connect();
  try {
    await c.query('BEGIN');
    const rows = await c.query(`SELECT a.component_id, a.prior_status FROM component_archive a JOIN components x ON x.id = a.component_id
                                 WHERE x.status = 'archived' FOR UPDATE OF x`);
    for (const r of rows.rows) {
      await c.query(`UPDATE components SET status=$2, updated_at=now() WHERE id=$1`, [r.component_id, r.prior_status]);
      await c.query('INSERT INTO review_events (target_type, target_id, from_status, to_status, actor, note) VALUES ($1,$2,$3,$4,$5,$6)',
        ['component', r.component_id, 'archived', r.prior_status, ctx.actor.id, 'Restored from the retired component gallery (Owner > Maintenance)']);
    }
    await c.query('DELETE FROM component_archive');
    await c.query('COMMIT');
    return rows.rows.length;
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

/**
 * First-owner setup, for a new deployment with no accounts yet. It only works while the users table is
 * empty, and only with the DIL_BOOTSTRAP_ADMIN_KEY from the host's settings, so a fresh site can be set up
 * from a browser without a laptop. Once one account exists it is closed for good.
 */
export async function setupStatus(ctx: Ctx) {
  const n = (await one(ctx.db, 'SELECT count(*)::int AS n FROM users'))!.n;
  return { needed: n === 0, key_configured: !!ctx.config.bootstrapAdminKey };
}

const setupInput = z.object({ key: z.string().min(1).max(500), email, name: z.string().trim().min(1).max(120), password: passwordSchema }).strict();

export async function setupOwner(ctx: Ctx, raw: unknown) {
  const v = setupInput.parse(raw);
  const boot = ctx.config.bootstrapAdminKey;
  const ok = !!boot && v.key.length === boot.length && timingSafeEqual(Buffer.from(v.key), Buffer.from(boot));
  if (!ok) throw new DilError('forbidden', 'That setup key is not right', 403);
  const hash = await hashPassword(v.password);
  const client = await ctx.db.connect();
  try {
    await client.query('BEGIN');
    await client.query('LOCK TABLE users IN EXCLUSIVE MODE');
    const n = (await one(client, 'SELECT count(*)::int AS n FROM users'))!.n;
    if (n > 0) throw new DilError('conflict', 'Setup is already done. Sign in instead.', 409);
    const u = await one(client, `INSERT INTO users (email, name, password_hash, role, email_verified_at, is_owner) VALUES ($1,$2,$3,'admin',now(),true) RETURNING id, email, name`,
      [v.email, v.name, hash]);
    await setMembership(client, LIBRARY, u.id, 'admin');
    await audit(client, { id: 'setup', kind: 'system', role: 'admin', name: 'First-owner setup', workspace: LIBRARY }, 'owner.setup', 'user', u.id, { email: v.email });
    await client.query('COMMIT');
    return { id: u.id, email: u.email, name: u.name };
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}
