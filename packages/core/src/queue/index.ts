import type { Db, Queryable } from '../db/index.ts';
import { one } from '../db/index.ts';
import { EventEmitter } from 'node:events';

/**
 * In-process signal that a job was added. A worker running inside the API process (DIL_INLINE_WORKER)
 * hears it even where Postgres NOTIFY can't reach it, such as through Neon's pooled connection.
 * It fires a moment later, so the job's transaction has usually committed; polling covers the rest.
 */
export const jobSignals = new EventEmitter();
jobSignals.setMaxListeners(50);

/** A Postgres-backed job queue. Several workers can claim jobs at once: rows are locked with SKIP LOCKED. */
export interface Job<P = any> {
  id: number;
  type: string;
  payload: P;
  attempts: number;
  max_attempts: number;
}

export async function enqueue(q: Queryable, type: string, payload: unknown, opts: { runAt?: Date; maxAttempts?: number } = {}): Promise<number> {
  const row = await one(q, 'INSERT INTO jobs (type, payload, run_at, max_attempts) VALUES ($1,$2,$3,$4) RETURNING id', [
    type,
    JSON.stringify(payload ?? {}),
    opts.runAt ?? new Date(),
    opts.maxAttempts ?? 3,
  ]);
  await q.query(`SELECT pg_notify('dil_jobs', $1)`, [type]);
  if (jobSignals.listenerCount('job')) for (const ms of [250, 1500]) setTimeout(() => jobSignals.emit('job', type), ms).unref();
  return Number(row!.id);
}

/** Claims the next runnable job of the given types, or returns null. */
export async function claim(db: Db, workerId: string, types?: string[]): Promise<Job | null> {
  const row = await one(db, `
    UPDATE jobs SET status='running', locked_at=now(), locked_by=$1, attempts=attempts+1
    WHERE id = (
      SELECT id FROM jobs
      WHERE status='queued' AND run_at <= now() ${types?.length ? 'AND type = ANY($2)' : ''}
      ORDER BY run_at, id
      FOR UPDATE SKIP LOCKED
      LIMIT 1
    )
    RETURNING id, type, payload, attempts, max_attempts`, types?.length ? [workerId, types] : [workerId]);
  return row ? { ...row, id: Number(row.id) } : null;
}

export async function complete(db: Db, id: number) {
  await db.query(`UPDATE jobs SET status='done', finished_at=now(), locked_at=NULL, locked_by=NULL WHERE id=$1`, [id]);
}

/** Records a failure. Retries with exponential backoff until max_attempts, then marks it failed. */
export async function fail(db: Db, job: Job, error: unknown, opts: { retryable?: boolean } = {}) {
  const message = error instanceof Error ? error.message : String(error);
  const retry = (opts.retryable ?? true) && job.attempts < job.max_attempts;
  const delayMs = Math.min(10 * 60_000, 2_000 * 2 ** (job.attempts - 1));
  await db.query(
    `UPDATE jobs SET status=$2, last_error=$3, locked_at=NULL, locked_by=NULL,
       run_at = CASE WHEN $2='queued' THEN now() + ($4 || ' milliseconds')::interval ELSE run_at END,
       finished_at = CASE WHEN $2='failed' THEN now() ELSE NULL END
     WHERE id=$1`,
    [job.id, retry ? 'queued' : 'failed', message.slice(0, 2000), String(delayMs)],
  );
  return { retried: retry, delayMs: retry ? delayMs : 0 };
}

/** Puts jobs from crashed workers back in the queue. */
export async function releaseStale(db: Db, olderThanMs = 15 * 60_000): Promise<number> {
  const r = await db.query(
    `UPDATE jobs SET status='queued', locked_at=NULL, locked_by=NULL, last_error=coalesce(last_error,'') || ' [released after worker timeout]'
     WHERE status='running' AND locked_at < now() - ($1 || ' milliseconds')::interval`,
    [String(olderThanMs)],
  );
  return r.rowCount ?? 0;
}

export async function cancelJobs(q: Queryable, type: string, key: string, value: string) {
  await q.query(`UPDATE jobs SET status='cancelled', finished_at=now() WHERE status='queued' AND type=$1 AND payload->>$2 = $3`, [type, key, value]);
}

export async function queueStats(db: Db) {
  const r = await db.query(`SELECT status, count(*)::int AS n FROM jobs GROUP BY status`);
  return Object.fromEntries(r.rows.map((x) => [x.status, x.n])) as Record<string, number>;
}
