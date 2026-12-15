import { z } from 'zod';
import type { Ctx } from '../context.ts';
import { audit, requireRole, requireVerified, actorWorkspace, LIBRARY } from '../context.ts';
import type { Db } from '../db/index.ts';
import { one, many } from '../db/index.ts';
import { DilError, badRequest, notFound } from '../errors.ts';
import { planOf, type PlanLimits } from '../plans.ts';

/**
 * Workspaces are the tenants. Each has a plan with limits; the library (WSP-0001) has none. Limits are
 * checked before the work starts, so a team hears at once rather than from a failed job.
 */

type LimitKind = keyof PlanLimits;

const LIMIT_TEXT: Record<LimitKind, string> = {
  members: 'members (including open invites)',
  api_keys: 'active API keys',
  imports_per_month: 'imports this month',
  references: 'references',
  api_requests_per_day: 'API requests today',
};

async function used(db: Db, ws: string, kind: LimitKind): Promise<number> {
  switch (kind) {
    case 'members':
      return (await one(db, `SELECT (SELECT count(*) FROM memberships WHERE workspace_id=$1)
        + (SELECT count(*) FROM invites WHERE workspace_id=$1 AND accepted_at IS NULL AND NOT revoked AND expires_at > now()) AS n`, [ws]))!.n * 1;
    case 'api_keys':
      return (await one(db, 'SELECT count(*)::int AS n FROM api_keys WHERE workspace_id=$1 AND NOT revoked', [ws]))!.n;
    case 'imports_per_month':
      return (await one(db, `SELECT count(*)::int AS n FROM imports WHERE workspace_id=$1 AND parent_id IS NULL AND created_at >= date_trunc('month', now())`, [ws]))!.n;
    case 'references':
      return (await one(db, `SELECT count(*)::int AS n FROM "references" WHERE workspace_id=$1 AND status NOT IN ('rejected','archived')`, [ws]))!.n;
    case 'api_requests_per_day':
      return requestsToday(db, ws);
  }
}

/** Refuses the next one of `kind` when the workspace's plan has no room left. */
export async function checkLimit(ctx: Ctx, ws: string, kind: LimitKind, adding = 1) {
  if (ws === LIBRARY) return;
  const w = await one(ctx.db, 'SELECT plan, suspended FROM workspaces WHERE id=$1', [ws]);
  if (!w) throw notFound('Workspace', ws);
  if (w.suspended) throw new DilError('forbidden', 'This workspace is suspended; it can be read but not changed', 403, { reason: 'suspended' });
  const plan = planOf(w.plan);
  const limit = plan.limits[kind];
  if (limit === null) return;
  const n = await used(ctx.db, ws, kind);
  if (n + adding > limit) {
    throw new DilError('plan_limit', `The ${plan.name} plan allows ${limit} ${LIMIT_TEXT[kind]}, and this workspace has ${n}`, 403,
      { limit: kind, allowed: limit, used: n, plan: plan.id });
  }
}

// ---------------------------------------------------------------- request metering

// Requests are counted in memory and written every half minute, so metering costs no query per call.
const pending = new Map<string, number>();
const stored = new Map<string, { day: string; n: number; at: number }>();
const plans = new Map<string, { plan: string; at: number }>();
const today = () => new Date().toISOString().slice(0, 10);

export async function requestsToday(db: Db, ws: string): Promise<number> {
  const day = today();
  let s = stored.get(ws);
  if (!s || s.day !== day || Date.now() - s.at > 30_000) {
    const r = await one(db, 'SELECT api_requests FROM usage_daily WHERE workspace_id=$1 AND day=$2', [ws, day]);
    s = { day, n: Number(r?.api_requests ?? 0), at: Date.now() };
    stored.set(ws, s);
  }
  return s.n + (pending.get(`${ws}|${day}`) ?? 0);
}

/**
 * Counts one API or MCP request made with a workspace's API key, and refuses it past the plan's daily
 * limit. People using the portal are not counted: the limit is on agents.
 */
export async function meterRequest(ctx: Ctx) {
  const ws = actorWorkspace(ctx.actor);
  if (!ws || ws === LIBRARY || ctx.actor.kind !== 'api_key') return;
  let p = plans.get(ws);
  if (!p || Date.now() - p.at > 60_000) {
    const w = await one(ctx.db, 'SELECT plan FROM workspaces WHERE id=$1', [ws]);
    p = { plan: w?.plan ?? 'free', at: Date.now() };
    plans.set(ws, p);
  }
  const limit = planOf(p.plan).limits.api_requests_per_day;
  if (limit !== null && (await requestsToday(ctx.db, ws)) >= limit) {
    throw new DilError('plan_limit', `The ${planOf(p.plan).name} plan allows ${limit} API requests a day; the count starts again at midnight UTC`, 429,
      { limit: 'api_requests_per_day', allowed: limit, plan: p.plan });
  }
  const key = `${ws}|${today()}`;
  pending.set(key, (pending.get(key) ?? 0) + 1);
}

/** Writes the counted requests. Called on a timer and when the server stops. */
export async function flushUsage(db: Db) {
  const batch = [...pending.entries()];
  pending.clear();
  for (const [key, n] of batch) {
    const [ws, day] = key.split('|');
    try {
      await db.query(`INSERT INTO usage_daily (workspace_id, day, api_requests) VALUES ($1,$2,$3)
        ON CONFLICT (workspace_id, day) DO UPDATE SET api_requests = usage_daily.api_requests + EXCLUDED.api_requests`, [ws, day, n]);
      const s = stored.get(ws);
      if (s && s.day === day) s.n += n;
    } catch {
      // Keep the count for the next try rather than lose it.
      pending.set(key, (pending.get(key) ?? 0) + n);
    }
  }
}

/** Forgets cached plans, for tests and after the owner changes a plan. */
export function forgetPlan(ws?: string) {
  if (ws) { plans.delete(ws); stored.delete(ws); } else { plans.clear(); stored.clear(); pending.clear(); }
}

// ---------------------------------------------------------------- the caller's workspaces

const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'workspace';

/** Makes a workspace on the free plan with `userId` as its admin. */
export async function insertWorkspace(db: Db | any, name: string, userId: string) {
  const base = slugify(name);
  let slug = base;
  for (let i = 2; await one(db, 'SELECT 1 FROM workspaces WHERE lower(slug)=$1', [slug]); i++) slug = `${base}-${i}`;
  const w = await one(db, `INSERT INTO workspaces (name, slug, plan, created_by) VALUES ($1,$2,'free',$3) RETURNING id, name, slug, plan`, [name, slug, userId]);
  await db.query(`INSERT INTO memberships (workspace_id, user_id, role) VALUES ($1,$2,'admin')`, [w.id, userId]);
  return w;
}

export const MAX_OWN_WORKSPACES = 3;
const workspaceName = z.object({ name: z.string().trim().min(2).max(80) }).strict();

/** A signed-in, checked person makes another workspace. People may run a few; the owner, any number. */
export async function createWorkspace(ctx: Ctx, raw: unknown) {
  if (ctx.actor.kind !== 'user') throw new DilError('forbidden', 'Only a signed-in person can make a workspace', 403);
  requireVerified(ctx.actor);
  const v = workspaceName.parse(raw);
  if (!ctx.actor.owner) {
    const n = (await one(ctx.db, `SELECT count(*)::int AS n FROM workspaces WHERE created_by=$1 AND NOT is_library`, [ctx.actor.id]))!.n;
    if (n >= MAX_OWN_WORKSPACES) throw new DilError('plan_limit', `A person can start up to ${MAX_OWN_WORKSPACES} workspaces`, 403, { limit: 'workspaces', allowed: MAX_OWN_WORKSPACES });
  }
  const w = await insertWorkspace(ctx.db, v.name, ctx.actor.id);
  await audit(ctx.db, { ...ctx.actor, workspace: w.id }, 'workspace.created', 'workspace', w.id, { name: v.name });
  return { ...w, role: 'admin' };
}

/** Renames the admin's workspace. Plans and suspension are for the service owner. */
export async function renameWorkspace(ctx: Ctx, raw: unknown) {
  requireRole(ctx.actor, 'admin');
  const v = workspaceName.parse(raw);
  const ws = actorWorkspace(ctx.actor) ?? LIBRARY;
  const w = await one(ctx.db, 'UPDATE workspaces SET name=$2, updated_at=now() WHERE id=$1 RETURNING id, name, slug, plan', [ws, v.name]);
  await audit(ctx.db, ctx.actor, 'workspace.renamed', 'workspace', ws, { name: v.name });
  return w;
}

/** The plan, its limits and what is used now, for the usage page. Any member may look. */
export async function workspaceUsage(ctx: Ctx, wsIn?: string) {
  const ws = wsIn ?? actorWorkspace(ctx.actor) ?? LIBRARY;
  const w = await one(ctx.db, 'SELECT id, name, slug, plan, is_library, suspended, created_at FROM workspaces WHERE id=$1', [ws]);
  if (!w) throw notFound('Workspace', ws);
  const plan = planOf(w.plan);
  const kinds = Object.keys(plan.limits) as LimitKind[];
  const usage: Record<string, { used: number; limit: number | null }> = {};
  for (const k of kinds) usage[k] = { used: await used(ctx.db, ws, k), limit: plan.limits[k] };
  const days = await many(ctx.db, `SELECT day::text AS day, api_requests FROM usage_daily WHERE workspace_id=$1 AND day > current_date - 14 ORDER BY day`, [ws]);
  return { workspace: w, plan: { id: plan.id, name: plan.name }, usage, recent_days: days, billing: 'Billing is not switched on.' };
}

export function assertWorkspaceId(id: string) {
  if (!/^WSP-\d{4,}$/.test(id)) throw badRequest(`Not a workspace id: ${id}`);
}
