import { loadConfig, type Config } from './config.ts';
import { createDb, type Db } from './db/index.ts';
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
