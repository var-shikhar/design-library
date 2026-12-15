import { loadConfig, type Config } from './config.ts';
import { createDb, migrate, type Db } from './db/index.ts';
import { createStorage, type Storage } from './storage/index.ts';
import { SYSTEM, type Actor, type Ctx } from './context.ts';

export interface Runtime { config: Config; db: Db; storage: Storage; ctx(actor?: Actor): Ctx; close(): Promise<void> }

/** Builds the shared runtime that every app (API, worker, MCP, CLI) starts from. */
export function createRuntime(config: Config = loadConfig()): Runtime {
  const db = createDb(config.databaseUrl);
  const storage = createStorage(config.storage);
  return {
    config,
    db,
    storage,
    ctx: (actor: Actor = SYSTEM) => ({ db, storage, config, actor }),
    close: () => db.end(),
  };
}

/**
 * Applies migrations. With DATABASE_DIRECT_URL set (Neon's host without `-pooler`), migrations use that
 * direct connection, as Neon advises for schema changes; otherwise they use the app's own pool.
 */
export async function runMigrations(rt: Runtime, log: (m: string) => void = (m) => console.log(m)): Promise<string[]> {
  if (!rt.config.databaseDirectUrl) return migrate(rt.db, log);
  const direct = createDb(rt.config.databaseDirectUrl, 1);
  try {
    return await migrate(direct, log);
  } finally {
    await direct.end();
  }
}
