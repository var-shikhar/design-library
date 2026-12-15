import type { Ctx } from '../context.ts';
import { audit, inWorkspace, requireRole } from '../context.ts';
import { one } from '../db/index.ts';
import { notFound } from '../errors.ts';
import { enqueue } from '../queue/index.ts';
import { ANALYSIS_JOB } from '../pipeline/analyse.ts';
import { describeProvider } from '../ai/index.ts';

/** Queues analysis again for a reference, for example after a new AI provider is configured. Curators only. */
export async function reanalyseReference(ctx: Ctx, referenceId: string, opts: { review?: boolean } = {}) {
  requireRole(ctx.actor, 'curator');
  const ref = await one(ctx.db, 'SELECT id, workspace_id FROM "references" WHERE id=$1', [referenceId]);
  if (!ref || !inWorkspace(ctx.actor, ref.workspace_id)) throw notFound('Reference', referenceId);
  const jobId = await enqueue(ctx.db, ANALYSIS_JOB, { reference_id: referenceId, review: opts.review !== false });
  await audit(ctx.db, ctx.actor, 'reference.reanalysis_queued', 'reference', referenceId, { job_id: jobId, review: opts.review !== false });
  return { reference_id: referenceId, job_id: jobId, status: 'queued' };
}

/** The AI settings in effect, without the key. */
export function aiStatus(ctx: Ctx) {
  requireRole(ctx.actor, 'curator');
  const c = ctx.config.ai;
  return {
    ...describeProvider(c),
    key_set: !!c.apiKey,
    timeout_ms: c.timeoutMs, max_retries: c.maxRetries, max_tokens: c.maxTokens, effort: c.effort ?? null, max_images: c.maxImages,
    note: 'Imports always work without a model. When a model is configured, its review is validated and only suggests labels.',
  };
}
