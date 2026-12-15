import type { Ctx } from '../context.ts';
import { audit, inWorkspace, LIBRARY, requireRole } from '../context.ts';
import { one, many } from '../db/index.ts';
import { notFound } from '../errors.ts';
import { enqueue } from '../queue/index.ts';
import { COMPONENTS_JOB } from '../pipeline/components.ts';

/**
 * Queues component extraction again for a reference. Sections that already have a component keep it,
 * so approved or curated components are never rebuilt. Curators only.
 */
export async function rebuildComponents(ctx: Ctx, referenceId: string, opts: { maxComponents?: number; minConfidence?: number } = {}) {
  requireRole(ctx.actor, 'curator');
  const ref = await one(ctx.db, 'SELECT id, workspace_id FROM "references" WHERE id=$1', [referenceId]);
  if (!ref || !inWorkspace(ctx.actor, ref.workspace_id)) throw notFound('Reference', referenceId);
  const jobId = await enqueue(ctx.db, COMPONENTS_JOB, { reference_id: referenceId, max_components: opts.maxComponents, min_confidence: opts.minConfidence });
  await audit(ctx.db, ctx.actor, 'components.rebuild_queued', 'reference', referenceId, { job_id: jobId });
  return { reference_id: referenceId, job_id: jobId, status: 'queued' };
}

/** One component with its media, provenance and relations. Restricted or unapproved items are for curators. */
export async function getComponent(ctx: Ctx, id: string) {
  const c = await one(ctx.db, 'SELECT * FROM components WHERE id=$1', [id]);
  if (!c) throw notFound('Component', id);
  // Another workspace's items read as missing; in one's own workspace an unreviewed item needs a curator.
  if (!inWorkspace(ctx.actor, c.workspace_id) && !(c.workspace_id === LIBRARY && c.status === 'approved' && !c.restricted)) throw notFound('Component', id);
  if (c.status !== 'approved' || c.restricted) requireRole(ctx.actor, 'curator');
  delete c.search;
  const media = await many(ctx.db, `SELECT kind, path, media_type, storage_key, size, variant FROM artifacts WHERE owner_type='component' AND owner_id=$1 ORDER BY kind, path`, [id]);
  const provenance = await one(ctx.db, `SELECT * FROM provenance_records WHERE owner_type='component' AND owner_id=$1`, [id]);
  const relations = await many(ctx.db,
    `SELECT relation, origin, note, CASE WHEN from_type='component' AND from_id=$1 THEN to_type ELSE from_type END AS type,
            CASE WHEN from_type='component' AND from_id=$1 THEN to_id ELSE from_id END AS id
       FROM relations WHERE (from_type='component' AND from_id=$1) OR (to_type='component' AND to_id=$1) ORDER BY relation, id`, [id]);
  return { ...c, media, provenance, relations };
}

/** Components cut from one reference, newest first. */
export async function listReferenceComponents(ctx: Ctx, referenceId: string) {
  requireRole(ctx.actor, 'curator');
  const ref = await one(ctx.db, 'SELECT workspace_id FROM "references" WHERE id=$1', [referenceId]);
  if (!ref || !inWorkspace(ctx.actor, ref.workspace_id)) throw notFound('Reference', referenceId);
  return many(ctx.db, `SELECT id, name, category, variation, status, quality, thumbnail_key, segment_id FROM components WHERE reference_id=$1 ORDER BY id`, [referenceId]);
}
