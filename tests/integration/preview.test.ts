import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import { freshDb, TEST_DB_URL } from '../helpers/db.ts';
import type { Db } from '#core/db/index.ts';
import { loadConfig } from '#core/config.ts';
import { createStorage } from '#core/storage/index.ts';
import { SYSTEM, ANONYMOUS, type Actor } from '#core/context.ts';
import type { Runtime } from '#core/bootstrap.ts';
import { seedTaxonomy } from '#core/seed.ts';
import { addReferenceSet } from '#core/services/referenceSets.ts';
import { runKitPilot, ensureKitStyles } from '#core/services/recreated.ts';
import { componentPreview, purgeUtilities, classesOf, saveSharedStylesheet } from '#core/services/preview.ts';
import { getDesignReference } from '#core/services/retrieval.ts';
import { SOURCE_KITS } from '#core/recreate/sources.ts';
import { buildServer } from '../../apps/api/src/server.ts';

// Live previews are built from stored code. Nothing here reaches another website.

const MIT = 'MIT License\n\nCopyright (c) 2026 Someone\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.';
const KIT_CSS = '/*! tailwindcss */@import "https://fonts.googleapis.com/x";@layer theme{:root{--c:#111}}@layer base{*{box-sizing:border-box}}'
  + '@layer utilities{.p-6{padding:1.5rem}.text-lg{font-size:1.125rem}.unused-zz{color:red}.md\\:flex{@media (width>=48rem){display:flex}}.hover\\:underline{&:hover{text-decoration:underline}}}';

let db: Db;
let rt: Runtime;
let app: FastifyInstance;
before(async () => {
  db = await freshDb();
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-preview-'));
  const config = loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_CAPTURE_ENGINE: 'static', DIL_PUBLIC_READ: 'true' });
  const storage = createStorage(config.storage);
  rt = { config, db, storage, ctx: (actor: Actor = SYSTEM) => ({ db, storage, config, actor }), close: async () => {} };
  await seedTaxonomy(rt.ctx());
  app = await buildServer(rt);
});
after(async () => { await app.close(); await db.end(); });

test('purging keeps the utilities a component uses and everything outside the utilities layer', () => {
  const used = classesOf('<div class="p-6 md:flex hover:underline"><p class=\'text-lg\'>x</p></div>');
  assert.deepEqual([...used].sort(), ['hover:underline', 'md:flex', 'p-6', 'text-lg']);
  const out = purgeUtilities(KIT_CSS, used);
  for (const keep of ['--c:#111', 'box-sizing', '.p-6{', '.text-lg{', '.md\\:flex{@media', '.hover\\:underline{']) assert.ok(out.includes(keep), keep);
  assert.ok(!out.includes('unused-zz'));
  assert.equal(purgeUtilities('a{b:c', used), 'a{b:c', 'an unexpected shape is left as it is');
});

test('a showcase component previews its own code with no scripts, and drafts stay private', async () => {
  await addReferenceSet(rt.ctx(), 'showcase-reel', { shoot: false });
  const id = (await db.query(`SELECT id FROM components ORDER BY id LIMIT 1`)).rows[0].id;
  const r = await componentPreview(rt.ctx(), id);
  assert.equal(r.public, false);
  assert.match(r.html, /^<!doctype html>/);
  assert.match(r.html, /<style>/);
  assert.match(r.html, /lorem/i);
  assert.doesNotMatch(r.html, /<script|placeholder\.svg|https?:\/\//i);

  const anon = await app.inject({ method: 'GET', url: `/preview/components/${id}` });
  assert.equal(anon.statusCode, 404, 'a draft is not shown to visitors');
  assert.equal(anon.headers['x-frame-options'], 'DENY');

  await db.query(`UPDATE components SET status='approved' WHERE id=$1`, [id]);
  const res = await app.inject({ method: 'GET', url: `/preview/components/${id}` });
  assert.equal(res.statusCode, 200);
  assert.match(String(res.headers['content-type']), /^text\/html/);
  assert.equal(res.headers['x-frame-options'], 'SAMEORIGIN');
  const csp = String(res.headers['content-security-policy']);
  for (const d of ["default-src 'none'", 'sandbox', "frame-ancestors 'self'"]) assert.ok(csp.includes(d), d);
  assert.ok(!/script-src/.test(csp));
  assert.ok(/sandbox allow-same-origin;?$/.test(csp) && !/allow-scripts/.test(csp), 'the sandbox never allows scripts');
  assert.match(String(res.headers['cache-control']), /public/);
  assert.equal((await componentPreview(rt.ctx(ANONYMOUS), id)).public, true);
});

test('a kit pilot keeps its stylesheet once, and its previews get only the rules they use', async () => {
  const files = new Map<string, Buffer>([['LICENSE', Buffer.from(MIT)], ['public/component.css', Buffer.from(KIT_CSS)]]);
  const item = SOURCE_KITS.hyperui!.pilot[0]!;
  files.set(item.path, Buffer.from('<!doctype html><html><body><section class="p-6"><h2 class="text-lg">Plans</h2><img src="https://x.example/a.jpg" alt="a"></section></body></html>'));
  const run = await runKitPilot(rt.ctx(), 'hyperui', files, { limit: 1, shoot: false });
  assert.equal(run.stylesheet, 'saved');
  const id = run.created[0]!.id;
  const row = (await db.query(`SELECT manifest->'implementation'->>'stylesheet' AS s FROM components WHERE id=$1`, [id])).rows[0];
  assert.equal(row.s, 'hyperui');
  const kept = (await db.query(`SELECT css FROM shared_stylesheets WHERE key='hyperui'`)).rows[0].css;
  assert.doesNotMatch(kept, /@import|fonts\.googleapis/, 'outside fonts are removed before saving');

  const html = (await componentPreview(rt.ctx(), id)).html;
  assert.ok(html.includes('.p-6{padding:1.5rem}'));
  assert.ok(!html.includes('unused-zz'));
  assert.match(html, /src="data:image\/svg\+xml;base64,/);

  // A rerun saves nothing new and still points the existing draft at the stylesheet.
  await db.query(`UPDATE components SET manifest = manifest #- '{implementation,stylesheet}' WHERE id=$1`, [id]);
  const again = await runKitPilot(rt.ctx(), 'hyperui', files, { limit: 1, shoot: false });
  assert.equal(again.stylesheet, 'unchanged');
  assert.equal(again.existing.length, 1);
  const back = (await db.query(`SELECT manifest->'implementation'->>'stylesheet' AS s FROM components WHERE id=$1`, [id])).rows[0];
  assert.equal(back.s, 'hyperui');

  // Until the stylesheet is stored, the preview keeps unstyled markup readable and the detail says so.
  await db.query(`DELETE FROM shared_stylesheets WHERE key='hyperui'`);
  const bare = (await componentPreview(rt.ctx(), id)).html;
  assert.match(bare, /svg\{width:1\.5em/);
  const detail: any = await getDesignReference(rt.ctx(), id, 3);
  assert.equal(detail.implementation?.preview_styles, 'missing');
  await saveSharedStylesheet(db, 'hyperui', '.p-6{padding:1.5rem}', {});
  const ready: any = await getDesignReference(rt.ctx(), id, 3);
  assert.equal(ready.implementation?.preview_styles, 'included');
});

test('on start, kit components get the bundled kit stylesheet when none is stored', async () => {
  const ids = (await db.query(`SELECT id FROM components WHERE manifest->'source'->>'repository' = $1`, [SOURCE_KITS.hyperui!.repository])).rows.map((r) => r.id);
  assert.ok(ids.length >= 1);
  // A fresh install: no stylesheet stored, and the components point at none.
  await db.query(`DELETE FROM shared_stylesheets WHERE key='hyperui'`);
  await db.query(`UPDATE components SET manifest = manifest #- '{implementation,stylesheet}' WHERE id = ANY($1)`, [ids]);
  const first = await ensureKitStyles(rt.ctx());
  assert.deepEqual(first, [{ kit: 'hyperui', stylesheet: 'saved', linked: ids.length }]);
  const html = (await componentPreview(rt.ctx(), ids[0]!)).html;
  assert.match(html, /tailwindcss v4/, 'the real kit stylesheet is drawn');
  assert.ok(html.includes('.p-6{'), 'with the rules the component uses');
  assert.doesNotMatch(html, /svg\{width:1\.5em/, 'and not the unstyled fallback');
  const detail: any = await getDesignReference(rt.ctx(), ids[0]!, 3);
  assert.equal(detail.implementation?.preview_styles, 'included');

  // Running again changes nothing, and a stylesheet saved by a pilot run is kept as it is.
  await saveSharedStylesheet(db, 'hyperui', '.p-6{padding:2rem}', {});
  const again = await ensureKitStyles(rt.ctx());
  assert.deepEqual(again, [{ kit: 'hyperui', stylesheet: 'kept', linked: 0 }]);
  const kept = (await db.query(`SELECT css FROM shared_stylesheets WHERE key='hyperui'`)).rows[0].css;
  assert.equal(kept, '.p-6{padding:2rem}');
});
