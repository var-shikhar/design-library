import pg from 'pg';
import { readdir, readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export type Db = pg.Pool;
export type Tx = pg.PoolClient;
export type Queryable = pg.Pool | pg.PoolClient;

/**
 * Opens a pool. Works with a local PostgreSQL or a hosted one such as Neon: the connection string
 * carries `sslmode=require`, and the timeouts allow for a serverless database waking up from idle.
 */
export function createDb(url: string, max = 10): Db {
  const pool = new pg.Pool({
    connectionString: url,
    max,
    connectionTimeoutMillis: 20_000, // a scaled-to-zero Neon compute can take a few seconds to wake
    idleTimeoutMillis: 30_000, // close idle clients before a hosted proxy drops them
    keepAlive: true,
  });
  pool.on('error', (e) => console.error('[db] idle client error', e.message));
  return pool;
}

export async function tx<T>(db: Db, fn: (c: Tx) => Promise<T>): Promise<T> {
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    const out = await fn(c);
    await c.query('COMMIT');
    return out;
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

export async function one<T = any>(q: Queryable, sql: string, params: unknown[] = []): Promise<T | undefined> {
  const r = await q.query(sql, params);
  return r.rows[0] as T | undefined;
}
export async function many<T = any>(q: Queryable, sql: string, params: unknown[] = []): Promise<T[]> {
  const r = await q.query(sql, params);
  return r.rows as T[];
}

const MIGRATIONS_DIR = join(dirname(fileURLToPath(import.meta.url)), 'migrations');

/**
 * Applies pending .sql migrations in order, each in its own transaction. Never drops data.
 * Each transaction takes a transaction-scoped advisory lock and re-reads what is applied, so two
 * processes starting together never apply a file twice. Nothing here needs a session, so it also
 * works through a transaction-mode pooler such as Neon's `-pooler` host.
 */
export async function migrate(db: Db, log = (m: string) => console.log(m)): Promise<string[]> {
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort();
  const applied: string[] = [];
  for (const f of files) {
    const sql = await readFile(join(MIGRATIONS_DIR, f), 'utf8');
    const ran = await tx(db, async (c) => {
      await c.query('SELECT pg_advisory_xact_lock(424242)');
      await c.query(`CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`);
      if (await one(c, 'SELECT 1 FROM schema_migrations WHERE name=$1', [f])) return false;
      await c.query(sql);
      await c.query('INSERT INTO schema_migrations(name) VALUES ($1)', [f]);
      return true;
    });
    if (ran) {
      log(`[migrate] applied ${f}`);
      applied.push(f);
    }
  }
  return applied;
}
