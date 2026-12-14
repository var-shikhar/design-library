import type { Db, Queryable } from './db/index.ts';
import type { Storage } from './storage/index.ts';
import type { Config } from './config.ts';
import { DilError } from './errors.ts';

export type Role = 'reader' | 'agent' | 'curator' | 'admin';
export interface Actor {
  id: string;                  // USR-0001, KEY-0001, or 'system'
  kind: 'user' | 'api_key' | 'system' | 'anonymous';
  role: Role;
  name?: string;
}

/** Everything a service needs. Routes, MCP tools, the worker and the CLI each build one. */
export interface Ctx {
  db: Db;
  storage: Storage;
  config: Config;
  actor: Actor;
}

export const SYSTEM: Actor = { id: 'system', kind: 'system', role: 'admin', name: 'System' };
export const ANONYMOUS: Actor = { id: 'anonymous', kind: 'anonymous', role: 'reader' };

const RANK: Record<Role, number> = { reader: 0, agent: 1, curator: 2, admin: 3 };

/** Agents rank above readers (they may submit) but never reach curator powers. */
export function requireRole(actor: Actor, role: Role) {
  if (RANK[actor.role] < RANK[role]) throw new DilError('forbidden', `This needs the ${role} role`, 403, { have: actor.role, need: role });
}
export function canSeeUnapproved(actor: Actor) {
  return RANK[actor.role] >= RANK.curator;
}

export async function audit(q: Queryable, actor: Actor, action: string, targetType: string | null, targetId: string | null, detail: Record<string, unknown> = {}) {
  await q.query('INSERT INTO audit_log (actor, action, target_type, target_id, detail) VALUES ($1,$2,$3,$4,$5)', [actor.id, action, targetType, targetId, JSON.stringify(detail)]);
}
