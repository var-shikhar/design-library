import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { one, many, migrate, createDb, type Db } from '#core/db/index.ts';
import { freshDb, TEST_DB_URL } from '../helpers/db.ts';

let db: Db;
before(async () => { db = await freshDb(); });
after(async () => { await db.end(); });

test('migrations apply once and are idempotent', async () => {
  const again = await migrate(db, () => {});
  assert.deepEqual(again, []);
  const rows = await many(db, 'select name from schema_migrations order by name');
  assert.deepEqual(rows.map((r) => r.name), ['001_foundation.sql', '002_auth.sql', '003_components.sql', '004_workspaces.sql', '005_shared_stylesheets.sql', '006_archive_components.sql']);
});

test('next_id gives readable, increasing ids per prefix', async () => {
  const a = await one(db, `select next_id('CMP') as id`);
  const b = await one(db, `select next_id('CMP') as id`);
  assert.equal(a.id, 'CMP-0001');
  assert.equal(b.id, 'CMP-0002');
});

test('generated search vectors rank names above descriptions', async () => {
  await db.query(`insert into design_worlds (slug, name, description) values ('editorial','Editorial','Magazine layouts'), ('minimalist','Minimalist','Editorial restraint')`);
  const rows = await many(db, `select slug from design_worlds where search @@ plainto_tsquery('english','editorial') order by ts_rank(search, plainto_tsquery('english','editorial')) desc`);
  assert.deepEqual(rows.map((r) => r.slug), ['editorial', 'minimalist']);
});

test('constraints reject bad statuses and duplicate emails', async () => {
  await assert.rejects(db.query(`insert into jobs (type, payload, status) values ('x','{}','exploded')`));
  await db.query(`insert into users (email, password_hash) values ('a@example.com','x')`);
  await assert.rejects(db.query(`insert into users (email, password_hash) values ('A@example.com','y')`));
});

test('three processes migrating at once apply each file exactly once, without a session lock', async () => {
  // A fresh schema stands in for an empty hosted database. Session locks are not used, so the same
  // code also runs through a transaction-mode pooler such as Neon's.
  const schema = `mig_${Date.now()}`;
  await db.query(`CREATE SCHEMA ${schema}`);
  const url = new URL(TEST_DB_URL);
  url.searchParams.set('options', `-c search_path=${schema},public`);
  const pools = [0, 1, 2].map(() => createDb(url.toString(), 2));
  try {
    const results = await Promise.all(pools.map((p) => migrate(p, () => {})));
    assert.equal(results.flat().length, 6, 'each migration file applied once in total');
    const rows = await many(pools[0]!, `select name from ${schema}.schema_migrations order by name`);
    assert.deepEqual(rows.map((r) => r.name), ['001_foundation.sql', '002_auth.sql', '003_components.sql', '004_workspaces.sql', '005_shared_stylesheets.sql', '006_archive_components.sql']);
  } finally {
    await Promise.all(pools.map((p) => p.end()));
    await db.query(`DROP SCHEMA ${schema} CASCADE`);
  }
});
