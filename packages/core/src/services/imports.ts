import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { Ctx } from '../context.ts';
import { audit, canSeeUnapproved, inWorkspace, ownSql, requireRole, actorWorkspace, LIBRARY } from '../context.ts';
import { checkLimit } from './workspaces.ts';
import { one, many, tx } from '../db/index.ts';
import { DilError, badRequest, notFound } from '../errors.ts';
import { bulkImportInput, importOptions, repositoryImportInput, sitemapImportInput, urlImportInput } from '../domain/schemas.ts';
import { validateUrl } from '../security/net.ts';
import { netPolicy } from '../capture/factory.ts';
import { sniffUpload, MEDIA_TYPES, UPLOAD_MAX_BYTES } from '../adapters/upload.ts';
import { parseBulkCsv, parseBulkJson } from '../adapters/discovery.ts';
import { describeAdapters } from '../adapters/index.ts';
import { repositoryAdapter } from '../adapters/repository.ts';
import { createImportRow, IMPORT_JOB } from '../pipeline/imports.ts';
import { cancelJobs, enqueue } from '../queue/index.ts';

/** Starting, watching, cancelling and retrying imports. The work itself runs in the worker. */

function parse<S extends z.ZodTypeAny>(schema: S, input: unknown): z.output<S> {
  const r = schema.safeParse(input);
  if (!r.success) throw badRequest('The import request is not valid', r.error.issues.map((i: z.ZodIssue) => ({ path: i.path.join('.'), message: i.message })));
  return r.data;
}

/** Who may start an import, and whether the workspace's plan has room for one more. */
async function mayImport(ctx: Ctx) {
  requireRole(ctx.actor, 'agent');
  const ws = actorWorkspace(ctx.actor) ?? LIBRARY;
  await checkLimit(ctx, ws, 'imports_per_month');
  await checkLimit(ctx, ws, 'references');
}

async function created(ctx: Ctx, id: string, method: string, detail: Record<string, unknown>) {
  await audit(ctx.db, ctx.actor, 'import.created', 'import', id, { method, ...detail });
  return getImport(ctx, id);
}

export async function createUrlImport(ctx: Ctx, raw: unknown) {
  await mayImport(ctx);
  const input = parse(urlImportInput, raw);
  // Refuse unsafe addresses now, so the caller hears at once rather than from a failed job.
  const u = validateUrl(input.url, netPolicy(ctx.config));
  const id = await createImportRow(ctx, 'url', { url: u.toString() }, input.options, ctx.actor.id);
  return created(ctx, id, 'url', { url: u.toString() });
}

export async function createBulkImport(ctx: Ctx, raw: unknown) {
  await mayImport(ctx);
  const input = parse(bulkImportInput, raw);
  const count = (input.urls?.length ?? 0) + (input.csv ? parseBulkCsv(input.csv).length : 0) + (input.json ? parseBulkJson(input.json).length : 0);
  if (!count) throw badRequest('The list has no URLs');
  const { options, ...rest } = input;
  const id = await createImportRow(ctx, 'bulk', rest, options, ctx.actor.id);
  return created(ctx, id, 'bulk', { rows: count });
}

export async function createSitemapImport(ctx: Ctx, raw: unknown) {
  await mayImport(ctx);
  const input = parse(sitemapImportInput, raw);
  const u = validateUrl(input.url, netPolicy(ctx.config));
  const id = await createImportRow(ctx, 'sitemap', { url: u.toString(), limit: input.limit }, input.options, ctx.actor.id);
  return created(ctx, id, 'sitemap', { url: u.toString() });
}

export async function createRepositoryImport(ctx: Ctx, raw: unknown) {
  await mayImport(ctx);
  const input = parse(repositoryImportInput, raw);
  const { normalized } = await repositoryAdapter.validate(ctx, { url: input.url, ref: input.ref, paths: input.paths });
  const id = await createImportRow(ctx, 'repository', normalized, input.options, ctx.actor.id);
  return created(ctx, id, 'repository', { url: normalized.url, ref: normalized.ref });
}

/** Stores an uploaded file privately, checks its type from its bytes, and queues the import. */
export async function createUploadImport(ctx: Ctx, file: { filename: string; body: Buffer }, rawOptions: unknown = {}) {
  await mayImport(ctx);
  const options = parse(importOptions, rawOptions ?? {});
  if (!file.body?.length) throw badRequest('The upload is empty');
  if (file.body.length > UPLOAD_MAX_BYTES) throw new DilError('bad_upload', `Uploads are limited to ${UPLOAD_MAX_BYTES} bytes`, 413);
  const kind = sniffUpload(file.body, file.filename);
  const safeName = (file.filename || `upload.${kind}`).replace(/[^\w.-]+/g, '_').replace(/^\.+/, '').slice(0, 120) || `upload.${kind}`;
  const key = `uploads/${randomUUID()}/${safeName}`;
  await ctx.storage.put(key, file.body, MEDIA_TYPES[kind]);
  const id = await createImportRow(ctx, 'upload', { upload_key: key, filename: safeName, media_type: MEDIA_TYPES[kind], size: file.body.length }, options, ctx.actor.id);
  return created(ctx, id, 'upload', { filename: safeName, kind, size: file.body.length });
}

const listQuery = z.object({
  status: z.enum(['queued', 'running', 'completed', 'partial', 'failed', 'cancelled']).optional(),
  method: z.string().max(20).optional(),
  parent: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
});

/** Curators see every import in their workspace; agents see the imports they started. */
export async function listImports(ctx: Ctx, raw: unknown = {}) {
  requireRole(ctx.actor, 'agent');
  const q = parse(listQuery, raw);
  const where: string[] = [];
  const params: unknown[] = [];
  where.push(ownSql('i', ctx.actor, params));
  if (!canSeeUnapproved(ctx.actor)) { params.push(ctx.actor.id); where.push(`i.created_by = $${params.length}`); }
  if (q.status) { params.push(q.status); where.push(`i.status = $${params.length}`); }
  if (q.method) { params.push(q.method); where.push(`i.method = $${params.length}`); }
  if (q.parent) { params.push(q.parent); where.push(`i.parent_id = $${params.length}`); }
  else where.push('i.parent_id IS NULL');
  const sqlWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = await one(ctx.db, `SELECT count(*)::int AS n FROM imports i ${sqlWhere}`, params);
  params.push(q.limit, q.offset);
  const items = await many(ctx.db, `
    SELECT i.id, i.method, i.status, i.input - 'hints' AS input, i.reference_id, i.parent_id, i.error, i.attempts, i.created_by, i.created_at, i.updated_at,
      (SELECT stage FROM import_stages s WHERE s.import_id=i.id AND s.status IN ('running','failed') ORDER BY ordinal LIMIT 1) AS current_stage,
      (SELECT count(*)::int FROM imports c WHERE c.parent_id=i.id) AS children
    FROM imports i ${sqlWhere} ORDER BY i.created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params);
  return { items: items.map(publicInput), total: total.n, limit: q.limit, offset: q.offset };
}

/** Upload keys are internal; callers see the file name only. */
function publicInput<T extends { input?: any }>(row: T): T {
  if (row.input?.upload_key) {
    const { upload_key: _k, ...rest } = row.input;
    return { ...row, input: rest };
  }
  return row;
}

export async function getImport(ctx: Ctx, id: string) {
  requireRole(ctx.actor, 'agent');
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound('Import', id);
  const imp = await one(ctx.db, `SELECT id, method, status, input - 'hints' AS input, options, source_id, reference_id, parent_id, error, attempts, created_by, created_at, updated_at, workspace_id FROM imports WHERE id=$1`, [id]);
  if (!imp || !inWorkspace(ctx.actor, imp.workspace_id) || (!canSeeUnapproved(ctx.actor) && imp.created_by !== ctx.actor.id)) throw notFound('Import', id);
  const stages = await many(ctx.db, 'SELECT stage, ordinal, status, started_at, finished_at, detail, error FROM import_stages WHERE import_id=$1 ORDER BY ordinal', [id]);
  const children = await many(ctx.db, `SELECT id, status, input->>'url' AS url, reference_id, error FROM imports WHERE parent_id=$1 ORDER BY created_at`, [id]);
  const job = await one(ctx.db, `SELECT status, attempts, max_attempts, run_at, last_error FROM jobs WHERE type=$1 AND payload->>'import_id'=$2 ORDER BY id DESC LIMIT 1`, [IMPORT_JOB, id]);
  const reference = imp.reference_id
    ? await one(ctx.db, `SELECT id, title, url, status, is_sample, restricted, captured_at, capture FROM "references" WHERE id=$1`, [imp.reference_id])
    : null;
  const childSummary = children.reduce<Record<string, number>>((acc, c) => { acc[c.status] = (acc[c.status] ?? 0) + 1; return acc; }, {});
  return publicInput({ ...imp, stages, children, child_summary: childSummary, job: job ?? null, reference });
}

export async function cancelImport(ctx: Ctx, id: string) {
  const imp = await getImport(ctx, id);
  if (!['queued', 'running'].includes(imp.status) && !(imp.children ?? []).some((c: any) => ['queued', 'running'].includes(c.status))) {
    throw new DilError('conflict', `Import is ${imp.status} and cannot be cancelled`, 409);
  }
  await tx(ctx.db, async (c) => {
    const ids = [id, ...imp.children.filter((ch: any) => ['queued', 'running'].includes(ch.status)).map((ch: any) => ch.id)];
    await c.query(`UPDATE imports SET status='cancelled', updated_at=now() WHERE id = ANY($1) AND status IN ('queued','running')`, [ids]);
    for (const i of ids) await cancelJobs(c, IMPORT_JOB, 'import_id', i);
    await audit(c, ctx.actor, 'import.cancelled', 'import', id, { cancelled: ids.length });
  });
  return getImport(ctx, id);
}

/** Runs a failed, partial or cancelled import again from the start. */
export async function retryImport(ctx: Ctx, id: string) {
  const imp = await getImport(ctx, id);
  if (!['failed', 'partial', 'cancelled'].includes(imp.status)) throw new DilError('conflict', `Import is ${imp.status}; only failed, partial or cancelled imports can be retried`, 409);
  await tx(ctx.db, async (c) => {
    await c.query(`UPDATE imports SET status='queued', error=NULL, updated_at=now() WHERE id=$1`, [id]);
    await c.query(`UPDATE import_stages SET status='pending', started_at=NULL, finished_at=NULL, error=NULL WHERE import_id=$1`, [id]);
    await enqueue(c, IMPORT_JOB, { import_id: id }, { maxAttempts: 3 });
    await audit(c, ctx.actor, 'import.retried', 'import', id, {});
  });
  return getImport(ctx, id);
}

export function importMethods() {
  return describeAdapters();
}
