import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { freshDb } from '../helpers/db.ts';
import type { Db } from '#core/db/index.ts';
import { enqueue, claim, complete, fail, releaseStale, cancelJobs, queueStats, jobSignals } from '#core/queue/index.ts';

let db: Db;
before(async () => { db = await freshDb(); });
after(async () => { await db.end(); });

test('jobs are claimed once each, even by competing workers', async () => {
  const ids = await Promise.all([1, 2, 3].map((n) => enqueue(db, 'test.a', { n })));
  const claims = await Promise.all([claim(db, 'w1'), claim(db, 'w2'), claim(db, 'w3'), claim(db, 'w4')]);
  const got = claims.filter(Boolean).map((j) => j!.id).sort();
  assert.deepEqual(got, [...ids].sort());
  assert.equal(claims.filter((c) => c === null).length, 1);
  for (const j of claims) if (j) await complete(db, j.id);
  assert.equal((await queueStats(db)).done, 3);
});

test('claims can be limited to job types', async () => {
  await enqueue(db, 'test.other', {});
  assert.equal(await claim(db, 'w', ['test.nothing']), null);
  const j = await claim(db, 'w', ['test.other']);
  assert.equal(j?.type, 'test.other');
  await complete(db, j!.id);
});

test('failures back off exponentially and stop at max_attempts', async () => {
  const id = await enqueue(db, 'test.flaky', {}, { maxAttempts: 2 });
  const j1 = (await claim(db, 'w'))!;
  assert.equal(j1.id, id);
  const r1 = await fail(db, j1, new Error('first'));
  assert.deepEqual(r1, { retried: true, delayMs: 2000 });
  assert.equal(await claim(db, 'w'), null, 'not runnable during backoff');
  const row = (await db.query('SELECT status, run_at > now() AS later, last_error FROM jobs WHERE id=$1', [id])).rows[0];
  assert.deepEqual([row.status, row.later, row.last_error], ['queued', true, 'first']);
  await db.query('UPDATE jobs SET run_at=now() WHERE id=$1', [id]);
  const j2 = (await claim(db, 'w'))!;
  assert.equal(j2.attempts, 2);
  const r2 = await fail(db, j2, new Error('second'));
  assert.equal(r2.retried, false);
  assert.equal((await db.query('SELECT status FROM jobs WHERE id=$1', [id])).rows[0].status, 'failed');
});

test('non-retryable failures stop at once', async () => {
  const id = await enqueue(db, 'test.final', {}, { maxAttempts: 5 });
  const j = (await claim(db, 'w'))!;
  await fail(db, j, new Error('no'), { retryable: false });
  assert.equal((await db.query('SELECT status FROM jobs WHERE id=$1', [id])).rows[0].status, 'failed');
});

test('stale running jobs return to the queue and queued jobs can be cancelled', async () => {
  const id = await enqueue(db, 'test.stale', { k: 'v1' });
  await claim(db, 'crashed-worker');
  await db.query(`UPDATE jobs SET locked_at = now() - interval '1 hour' WHERE id=$1`, [id]);
  assert.equal(await releaseStale(db, 60_000), 1);
  assert.equal((await db.query('SELECT status FROM jobs WHERE id=$1', [id])).rows[0].status, 'queued');
  await cancelJobs(db, 'test.stale', 'k', 'v1');
  assert.equal((await db.query('SELECT status FROM jobs WHERE id=$1', [id])).rows[0].status, 'cancelled');
});

test('a worker in the same process hears new jobs without Postgres NOTIFY', async () => {
  const heard: string[] = [];
  const listener = (type: string) => heard.push(type);
  jobSignals.on('job', listener);
  try {
    const id = await enqueue(db, 'test.signal', {});
    await new Promise((r) => setTimeout(r, 400));
    assert.deepEqual(heard, ['test.signal']);
    const j = await claim(db, 'w', ['test.signal']);
    assert.equal(j?.id, id);
    await complete(db, id);
  } finally { jobSignals.off('job', listener); }
});
