import type { Db, Queryable } from './db/index.ts';
import type { Storage } from './storage/index.ts';
import type { Config } from './config.ts';
import { DilError } from './errors.ts';

export type Role = 'reader' | 'agent' | 'curator' | 'admin';
export interface Actor {
  id: string;                  // USR-0001, KEY-0001, or 'system'
  kind: 'user' | 'api_key' | 'system' | 'anonymous';
  role: Role;                  // the role in `workspace`
  name?: string;
  workspace?: string;          // WSP-0001 when left out; a system actor without one sees every workspace
  owner?: boolean;             // the platform owner: the owner panel, plans and suspension
  verified?: boolean;          // false for a person who has not checked their email yet
}

/** Everything a service needs. Routes, MCP tools, the worker and the CLI each build one. */
export interface Ctx {
  db: Db;
  storage: Storage;
  config: Config;
  actor: Actor;
}

export const SYSTEM: Actor = { id: 'system', kind: 'system', role: 'admin', name: 'System', owner: true };
/** The shared library. Its approved, unrestricted items are readable by everyone; other workspaces are private. */
export const LIBRARY = 'WSP-0001';
export const ANONYMOUS: Actor = { id: 'anonymous', kind: 'anonymous', role: 'reader' };

const RANK: Record<Role, number> = { reader: 0, agent: 1, curator: 2, admin: 3 };

/** Agents rank above readers (they may submit) but never reach curator powers. */
export function requireRole(actor: Actor, role: Role) {
  if (RANK[actor.role] < RANK[role]) throw new DilError('forbidden', `This needs the ${role} role`, 403, { have: actor.role, need: role });
  // Anything beyond reading needs a checked email address.
  if (role !== 'reader') requireVerified(actor);
}
export function canSeeUnapproved(actor: Actor) {
  return RANK[actor.role] >= RANK.curator;
}
export function roleAtLeast(role: Role, need: Role) {
  return RANK[role] >= RANK[need];
}

/** The workspace the actor works in, or null for a system actor that may see every workspace. */
export function actorWorkspace(actor: Actor): string | null {
  if (actor.kind === 'system' && !actor.workspace) return null;
  return actor.workspace ?? LIBRARY;
}
/** Whether a row in workspace `ws` belongs to the actor's own workspace. */
export function inWorkspace(actor: Actor, ws: string | null | undefined) {
  const mine = actorWorkspace(actor);
  return mine === null || (ws ?? LIBRARY) === mine;
}
/** Whether the actor may see a row's unapproved or restricted items: curators, in their own workspace. */
export function canSeeHiddenIn(actor: Actor, ws: string | null | undefined) {
  return canSeeUnapproved(actor) && inWorkspace(actor, ws);
}

/**
 * SQL that keeps only rows the actor may read: the actor's own workspace (with unreviewed items for
 * curators when asked), plus the library's approved, unrestricted items. `params` gets the workspace id.
 */
export function visibleSql(alias: string, actor: Actor, params: unknown[], allowUnapproved: boolean) {
  const a = alias;
  const status = allowUnapproved ? `${a}.status NOT IN ('rejected','archived')` : `${a}.status='approved' AND NOT ${a}.restricted`;
  const ws = actorWorkspace(actor);
  if (ws === null) return `(${status})`;
  params.push(ws);
  const n = params.length;
  return `((${a}.workspace_id=$${n} AND ${status}) OR (${a}.workspace_id='${LIBRARY}' AND ${a}.status='approved' AND NOT ${a}.restricted))`;
}
/** SQL that keeps only rows in the actor's own workspace (every row for a system actor). */
export function ownSql(alias: string, actor: Actor, params: unknown[]) {
  const ws = actorWorkspace(actor);
  if (ws === null) return 'true';
  params.push(ws);
  return `${alias}.workspace_id=$${params.length}`;
}

/** The platform owner only: plans, suspension and the cross-workspace view. */
export function requireOwner(actor: Actor) {
  if (!actor.owner) throw new DilError('forbidden', 'This is for the owner of the service', 403);
}
/** Shared vocabulary (taxonomy, worlds, knowledge) is edited by library curators or the owner. */
export function requireLibraryCurator(actor: Actor) {
  if (actor.owner) return;
  requireRole(actor, 'curator');
  if (actorWorkspace(actor) !== LIBRARY) throw new DilError('forbidden', "Only the library's curators can change shared vocabulary", 403);
}
/** People must check their email before they change anything. API keys and the system are not people. */
export function requireVerified(actor: Actor) {
  if (actor.kind === 'user' && actor.verified === false) {
    throw new DilError('forbidden', 'Check your email address first; we sent you a link', 403, { reason: 'email_unverified' });
  }
}

export async function audit(q: Queryable, actor: Actor, action: string, targetType: string | null, targetId: string | null, detail: Record<string, unknown> = {}) {
  await q.query('INSERT INTO audit_log (actor, action, target_type, target_id, detail, workspace_id) VALUES ($1,$2,$3,$4,$5,$6)',
    [actor.id, action, targetType, targetId, JSON.stringify(detail), actor.kind === 'anonymous' ? null : actorWorkspace(actor)]);
}
