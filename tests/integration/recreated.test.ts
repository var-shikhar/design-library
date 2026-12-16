import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { freshDb, TEST_DB_URL } from '../helpers/db.ts';
import type { Db } from '#core/db/index.ts';
import { loadConfig } from '#core/config.ts';
import { createStorage } from '#core/storage/index.ts';
import { SYSTEM, ANONYMOUS, type Actor, type Ctx } from '#core/context.ts';
import { seedTaxonomy } from '#core/seed.ts';
import { runKitPilot, importRecreatedComponent } from '#core/services/recreated.ts';
import { getComponentReference } from '#core/services/retrieval.ts';
import { reviewQueue } from '#core/services/curation.ts';
import { runOp } from '#core/services/ops.ts';
import { SOURCE_KITS } from '#core/recreate/sources.ts';

// The source-kit pilot on a made-up kit held in memory. Nothing here reaches another website.

let db: Db;
let ctx: (a?: Actor) => Ctx;
const MIT = 'MIT License\n\nCopyright (c) 2026 Someone\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.';
const example = (title: string) => `<!doctype html><html><head><link rel="stylesheet" href="/component.css"><script src="/component.js"></script></head>
<body><section class="p-6"><h2 class="text-lg">${title} Plans</h2><img src="https://images.unsplash.com/x.jpg" alt="Happy customer"><a href="https://brand.example">Start trial</a></section></body></html>`;

function kitFiles(licence = MIT): Map<string, Buffer> {
  const files = new Map<string, Buffer>([['LICENSE', Buffer.from(licence)], ['public/component.css', Buffer.from('@import url("https://fonts.googleapis.com/x");.p-6{padding:1.5rem}')]]);
  for (const item of SOURCE_KITS.hyperui!.pilot.slice(0, 3)) files.set(item.path, Buffer.from(example('Zebrafish')));
  return files;
}

before(async () => {
  db = await freshDb();
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-kit-'));
  const config = loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_CAPTURE_ENGINE: 'static', DIL_PUBLIC_READ: 'true' });
  const storage = createStorage(config.storage);
  ctx = (actor: Actor = SYSTEM) => ({ db, storage, config, actor });
  await seedTaxonomy(ctx());
});
after(async () => { await db.end(); });

test('a kit pilot makes drafts with code, provenance and no source words, and skips repeats', async () => {
  const run = await runKitPilot(ctx(), 'hyperui', kitFiles(), { limit: 3 });
  assert.equal(run.licence_found, 'MIT');
  assert.equal(run.created.length, 3);
  assert.equal(run.failed.length, 0);
  const id = run.created[0]!.id;

  const rows = (await db.query(`SELECT status, reconstruction_status, source_type, manifest FROM components ORDER BY id`)).rows;
  assert.ok(rows.every((r) => r.status === 'pending_review' && r.reconstruction_status === 'original_authorised' && r.source_type === 'repository'));
  const prov = (await db.query(`SELECT licence, permission_status, attribution, source_url, restrictions FROM provenance_records WHERE owner_id=$1`, [id])).rows[0];
  assert.equal(prov.licence, 'MIT');
  assert.equal(prov.permission_status, 'public_licence');
  assert.match(prov.attribution, /HyperUI by Mark Mead/);
  assert.match(prov.source_url, /^https:\/\/github\.com\/markmead\/hyperui\/blob\/main\/public\/examples\//);
  assert.ok(prov.restrictions.length > 0);

  const l3 = await getComponentReference(ctx(), { component_id: id, detail_level: 3 }) as any;
  const htmlOut: string = l3.implementation.html;
  assert.match(htmlOut, /<section class="p-6">/);
  for (const w of ['Zebrafish', 'Plans', 'Happy', 'Start trial', 'unsplash', 'brand.example', '<script']) assert.ok(!htmlOut.includes(w), `"${w}" should not be in the code`);
  assert.deepEqual(l3.implementation.requires, [{ kind: 'css', name: 'tailwindcss', version: '4' }]);
  assert.ok(l3.implementation.changes.includes('replaced text'));
  assert.ok(l3.limitations.some((l: string) => /browser engine is off/.test(l)), 'says honestly that there are no pictures');

  const l2 = await getComponentReference(ctx(), { component_id: id, detail_level: 2 }) as any;
  assert.equal(l2.implementation.available, true);
  assert.equal(l2.implementation.html, undefined, 'level 2 stays light');
  const noCode = await getComponentReference(ctx(), { component_id: id, include_code: false }) as any;
  assert.equal(noCode.implementation.html, undefined);

  // Drafts wait for a person: the public cannot see them, and they are in the review queue.
  await assert.rejects(getComponentReference(ctx(ANONYMOUS), { component_id: id }));
  const q = await reviewQueue(ctx(), { type: 'component' }) as any;
  assert.equal(q.items.length, 3);

  const again = await runKitPilot(ctx(), 'hyperui', kitFiles(), { limit: 3 });
  assert.equal(again.created.length, 0);
  assert.equal(again.existing.length, 3);
  const audit = (await db.query(`SELECT count(*)::int AS n FROM audit_log WHERE action='component.recreated'`)).rows[0].n;
  assert.equal(audit, 3);
});

test('a kit whose licence file does not match copies nothing', async () => {
  const before = (await db.query('SELECT count(*)::int AS n FROM components')).rows[0].n;
  await assert.rejects(runKitPilot(ctx(), 'hyperui', kitFiles('All rights reserved. Do not copy.')), /licence/i);
  assert.equal((await db.query('SELECT count(*)::int AS n FROM components')).rows[0].n, before);
});

test('only curators can copy, and the input is checked', async () => {
  await assert.rejects(runKitPilot(ctx(ANONYMOUS), 'hyperui', kitFiles()), /role|permission|sign in|forbidden/i);
  const base = { name: 'X', category: 'pricing', html: '<p>x</p>', rights: { licence: 'MIT', permission_status: 'public_licence', attribution: 'a', source_url: 'https://example.test/x' }, source: { name: 'K' } };
  await assert.rejects(importRecreatedComponent(ctx(), { ...base, rights: { ...base.rights, permission_status: 'unknown' } }));
  await assert.rejects(importRecreatedComponent(ctx(), { ...base, rights: { ...base.rights, source_url: 'javascript:alert(1)' } }));
  await assert.rejects(importRecreatedComponent(ctx(), { ...base, category: 'not-a-category' }), /category/i);
});

test('the owner action copies the pilot through the injected kit loader', async () => {
  await db.query(`DELETE FROM components`);
  await db.query(`DELETE FROM provenance_records WHERE owner_type='component'`);
  const r = await runOp(ctx(), 'copy-hyperui-pilot', { confirm: 'copy-hyperui-pilot' }, { migrate: async () => [], loadKit: async () => kitFiles() }) as any;
  assert.equal(r.created, 3);
  assert.equal(r.failed.length, SOURCE_KITS.hyperui!.pilot.length - 3, 'items missing from the made-up kit are reported, not invented');
  assert.match(r.message, /review queue/);
  await assert.rejects(runOp(ctx(), 'copy-hyperui-pilot', { confirm: 'yes' }, { migrate: async () => [] }), /confirm/);
});
