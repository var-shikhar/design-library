import { z } from 'zod';
import type { Ctx } from '../context.ts';
import { audit, requireOwner, LIBRARY } from '../context.ts';
import { one, many } from '../db/index.ts';
import { DilError, badRequest, conflict, notFound } from '../errors.ts';
import { PLAN_IDS, planOf } from '../plans.ts';
import { queueStats } from '../queue/index.ts';
import { forgetPlan, workspaceUsage, assertWorkspaceId } from './workspaces.ts';

/** The owner panel: every workspace, every account, the service's health. For the platform owner only. */

export async function listWorkspaces(ctx: Ctx, raw: unknown = {}) {
  requireOwner(ctx.actor);
  const f = z.object({ q: z.string().max(80).optional(), limit: z.coerce.number().int().min(1).max(200).default(100) }).parse(raw);
  const rows = await many(ctx.db, `
    SELECT w.id, w.name, w.slug, w.plan, w.is_library, w.suspended, w.created_at,
      (SELECT count(*)::int FROM memberships m WHERE m.workspace_id=w.id) AS members,
      (SELECT count(*)::int FROM "references" r WHERE r.workspace_id=w.id AND r.status NOT IN ('rejected','archived')) AS "references",
      (SELECT count(*)::int FROM components c WHERE c.workspace_id=w.id AND c.status NOT IN ('rejected','archived')) AS components,
      (SELECT count(*)::int FROM imports i WHERE i.workspace_id=w.id AND i.parent_id IS NULL AND i.created_at >= date_trunc('month', now())) AS imports_this_month,
      coalesce((SELECT api_requests FROM usage_daily u WHERE u.workspace_id=w.id AND u.day=current_date), 0) AS requests_today
    FROM workspaces w WHERE ($1::text IS NULL OR w.name ILIKE '%' || $1 || '%' OR w.slug ILIKE '%' || $1 || '%')
    ORDER BY w.is_library DESC, w.created_at DESC LIMIT $2`, [f.q ?? null, f.limit]);
  return rows.map((r) => ({ ...r, plan_name: planOf(r.plan).name }));
}

export async function getWorkspace(ctx: Ctx, id: string) {
  requireOwner(ctx.actor);
  assertWorkspaceId(id);
  const usage = await workspaceUsage(ctx, id);
  const members = await many(ctx.db, `SELECT u.id, u.email, u.name, m.role, u.disabled, u.last_login_at FROM memberships m JOIN users u ON u.id=m.user_id
    WHERE m.workspace_id=$1 ORDER BY m.created_at`, [id]);
  return { ...usage, members };
}

const workspacePatch = z.object({
  plan: z.enum(PLAN_IDS).optional(),
  suspended: z.boolean().optional(),
  name: z.string().trim().min(2).max(80).optional(),
}).strict();

/** Moves a workspace to another plan, suspends it or brings it back. The library stays as it is. */
export async function updateWorkspace(ctx: Ctx, id: string, raw: unknown) {
  requireOwner(ctx.actor);
  assertWorkspaceId(id);
  const v = workspacePatch.parse(raw);
  if (id === LIBRARY && (v.plan !== undefined || v.suspended !== undefined)) throw badRequest('The shared library has no plan and cannot be suspended');
  if (v.plan === 'library') throw badRequest('Only the shared library is on the library plan');
  const sets: string[] = [];
  const vals: unknown[] = [id];
  for (const [k, val] of Object.entries(v)) { vals.push(val); sets.push(`${k}=$${vals.length}`); }
  if (!sets.length) throw badRequest('Nothing to change');
  const w = await one(ctx.db, `UPDATE workspaces SET ${sets.join(', ')}, updated_at=now() WHERE id=$1 RETURNING id, name, slug, plan, suspended`, vals);
  if (!w) throw notFound('Workspace', id);
  forgetPlan(id);
  await audit(ctx.db, ctx.actor, 'workspace.updated', 'workspace', id, v);
  return w;
}

export async function listAllUsers(ctx: Ctx, raw: unknown = {}) {
  requireOwner(ctx.actor);
  const f = z.object({ q: z.string().max(120).optional(), limit: z.coerce.number().int().min(1).max(200).default(100) }).parse(raw);
  return many(ctx.db, `
    SELECT u.id, u.email, u.name, u.is_owner, u.disabled, u.email_verified_at IS NOT NULL AS email_verified, u.last_login_at, u.created_at,
      (SELECT json_agg(json_build_object('id', w.id, 'name', w.name, 'role', m.role) ORDER BY w.created_at)
         FROM memberships m JOIN workspaces w ON w.id=m.workspace_id WHERE m.user_id=u.id) AS workspaces
    FROM users u WHERE ($1::text IS NULL OR u.email ILIKE '%' || $1 || '%' OR u.name ILIKE '%' || $1 || '%')
    ORDER BY u.created_at DESC LIMIT $2`, [f.q ?? null, f.limit]);
}

const ownerUserPatch = z.object({ disabled: z.boolean().optional(), is_owner: z.boolean().optional() }).strict();

/** Disables or restores an account anywhere, or shares ownership of the service. One owner always stays. */
export async function updateAnyUser(ctx: Ctx, id: string, raw: unknown) {
  requireOwner(ctx.actor);
  const v = ownerUserPatch.parse(raw);
  const u = await one(ctx.db, 'SELECT id, is_owner FROM users WHERE id=$1', [id]);
  if (!u) throw notFound('User', id);
  if (u.is_owner && (v.is_owner === false || v.disabled)) {
    const owners = (await one(ctx.db, 'SELECT count(*)::int AS n FROM users WHERE is_owner AND NOT disabled'))!.n;
    if (owners <= 1) throw conflict('This is the last owner; make someone else an owner first');
  }
  const sets: string[] = [];
  const vals: unknown[] = [id];
  for (const [k, val] of Object.entries(v)) { vals.push(val); sets.push(`${k}=$${vals.length}`); }
  if (!sets.length) throw badRequest('Nothing to change');
  const after = await one(ctx.db, `UPDATE users SET ${sets.join(', ')}, updated_at=now() WHERE id=$1 RETURNING id, email, name, is_owner, disabled`, vals);
  await ctx.db.query('DELETE FROM sessions WHERE user_id=$1', [id]);
  await audit(ctx.db, ctx.actor, 'owner.user_updated', 'user', id, v);
  return after;
}

/** Counts across the service and the job queue, for the owner's dashboard. */
export async function systemStats(ctx: Ctx) {
  requireOwner(ctx.actor);
  const counts = await one(ctx.db, `SELECT
      (SELECT count(*)::int FROM workspaces) AS workspaces,
      (SELECT count(*)::int FROM workspaces WHERE suspended) AS suspended,
      (SELECT count(*)::int FROM users) AS users,
      (SELECT count(*)::int FROM users WHERE created_at > now() - interval '7 days') AS new_users_7d,
      (SELECT count(*)::int FROM "references" WHERE status NOT IN ('rejected','archived')) AS "references",
      (SELECT count(*)::int FROM components WHERE status NOT IN ('rejected','archived')) AS components,
      (SELECT count(*)::int FROM imports WHERE created_at > now() - interval '1 day') AS imports_24h,
      (SELECT coalesce(sum(api_requests),0)::int FROM usage_daily WHERE day=current_date) AS requests_today`);
  const plans = await many(ctx.db, 'SELECT plan, count(*)::int AS n FROM workspaces GROUP BY plan ORDER BY plan');
  return { counts, plans, queue: await queueStats(ctx.db), signup: ctx.config.signup, mail: ctx.config.mail.driver };
}

export const ownerAuditQuery = z.object({
  workspace: z.string().max(20).optional(),
  action: z.string().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  before: z.coerce.number().int().optional(),
}).strict();

export async function ownerAudit(ctx: Ctx, raw: unknown = {}) {
  requireOwner(ctx.actor);
  const f = ownerAuditQuery.parse(raw);
  return many(ctx.db, `SELECT * FROM audit_log WHERE ($1::text IS NULL OR workspace_id=$1) AND ($2::text IS NULL OR action LIKE $2 || '%')
     AND ($3::bigint IS NULL OR id < $3) ORDER BY id DESC LIMIT $4`, [f.workspace ?? null, f.action ?? null, f.before ?? null, f.limit]);
}

export function ensureNotLibrary(id: string) {
  if (id === LIBRARY) throw new DilError('forbidden', 'The shared library cannot be changed this way', 403);
}
