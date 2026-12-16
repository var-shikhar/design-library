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
import { runUiversePilot, importCodepen } from '#core/services/recreated.ts';
import { getComponentReference, searchDesign } from '#core/services/retrieval.ts';
import { componentPreview } from '#core/services/preview.ts';
import { listDiscover, addLinkOut, inspectLinkOut, refreshLinkPreviews } from '#core/services/discover.ts';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { review } from '#core/services/curation.ts';
import { runOp } from '#core/services/ops.ts';
import { UIVERSE_PILOT } from '#core/recreate/uiverse.ts';

// Uiverse pilot, CodePen import and Discover link-outs, on made-up files held in memory.
// Nothing here reaches another website.

let db: Db;
let ctx: (a?: Actor) => Ctx;
const curator: Actor = { id: 'curator-1', role: 'curator', kind: 'user' } as Actor;
const MIT = 'MIT License\n\nCopyright (c) 2023 Uiverse.io\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.';
const element = (author: string) => `<button class="pill">Join the waitlist</button>
<script>alert(1)</script>
<style>
/* From Uiverse.io by ${author} - Tags: simple, button */
.pill { padding: 12px 24px; border-radius: 999px; background: #111; color: #fff; }
.pill::before { content: "Hello there"; }
</style>`;

function galaxy(licence = MIT, count = 3): Map<string, Buffer> {
  const files = new Map<string, Buffer>([['LICENSE', Buffer.from(licence)]]);
  for (const p of UIVERSE_PILOT.slice(0, count)) files.set(p.path, Buffer.from(element(p.path.split('/').pop()!.split('_')[0]!)));
  return files;
}

before(async () => {
  db = await freshDb();
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-uiv-'));
  const config = loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_CAPTURE_ENGINE: 'static', DIL_PUBLIC_READ: 'true', DIL_ALLOW_PRIVATE_HOSTS: '127.0.0.1' });
  const storage = createStorage(config.storage);
  ctx = (actor: Actor = SYSTEM) => ({ db, storage, config, actor });
  await seedTaxonomy(ctx());
});
after(async () => { await db.end(); });

test('the Uiverse pilot makes credited drafts with no scripts and no source words, and skips repeats', async () => {
  const run = await runUiversePilot(ctx(curator), galaxy());
  assert.equal(run.licence_found, 'MIT');
  assert.equal(run.created.length, 3);
  assert.equal(run.failed.length, UIVERSE_PILOT.length - 3, 'missing files are reported, not invented');
  const first = UIVERSE_PILOT[0]!;
  const id = run.created[0]!.id;
  const author = first.path.split('/').pop()!.split('_')[0]!;

  const prov = (await db.query(`SELECT licence, permission_status, attribution, source_url, original_author FROM provenance_records WHERE owner_id=$1`, [id])).rows[0];
  assert.equal(prov.licence, 'MIT');
  assert.equal(prov.permission_status, 'public_licence');
  assert.equal(prov.original_author, author);
  assert.match(prov.attribution, new RegExp(`From Uiverse\\.io by ${author} \\(MIT licence\\)`));
  assert.match(prov.source_url, /^https:\/\/uiverse\.io\//);
  const status = (await db.query(`SELECT status, category FROM components WHERE id=$1`, [id])).rows[0];
  assert.equal(status.status, 'pending_review', 'nothing is published without review');
  assert.equal(status.category, first.category);

  const l3 = await getComponentReference(ctx(), { component_id: id, detail_level: 3 }) as any;
  const html: string = l3.implementation.html;
  assert.ok(!/<script/i.test(html), 'scripts are removed');
  assert.ok(!/Join the waitlist|Hello there/.test(html), 'words, including CSS content strings, are replaced');
  assert.match(html, /border-radius: 999px/, 'the look is kept');
  assert.deepEqual(l3.implementation.preview, { layout: 'center', background: first.background });
  assert.ok(['simple', 'intermediate', 'advanced'].includes(l3.implementation.difficulty));

  const again = await runUiversePilot(ctx(curator), galaxy());
  assert.equal(again.created.length, 0);
  assert.equal(again.existing.length, 3);
});

test('a Uiverse copy whose licence is not MIT copies nothing, and visitors cannot run it', async () => {
  const before = (await db.query('SELECT count(*)::int AS n FROM components')).rows[0].n;
  await assert.rejects(runUiversePilot(ctx(curator), galaxy('All rights reserved.')), /licence/i);
  await assert.rejects(runUiversePilot(ctx(ANONYMOUS), galaxy()), /role|permission|sign in|forbidden/i);
  assert.equal((await db.query('SELECT count(*)::int AS n FROM components')).rows[0].n, before);
});

test('a centred preview uses its own background, and a picked one only when it is a plain colour', async () => {
  const id = (await db.query(`SELECT id FROM components ORDER BY id LIMIT 1`)).rows[0].id;
  const own = await componentPreview(ctx(), id);
  assert.match(own.html, /display:flex;align-items:center;justify-content:center/);
  assert.match(own.html, new RegExp(UIVERSE_PILOT[0]!.background));
  const picked = await componentPreview(ctx(), id, { background: '0a0b0c' });
  assert.match(picked.html, /#0a0b0c/);
  const bad = await componentPreview(ctx(), id, { background: 'red;background:url(https://x.test)' });
  assert.ok(!/x\.test/.test(bad.html));
});

test('search cards carry styling, difficulty and the preview look once approved', async () => {
  const id = (await db.query(`SELECT id FROM components ORDER BY id LIMIT 1`)).rows[0].id;
  await review(ctx(curator), 'component', id, 'approve');
  const res = await searchDesign(ctx(ANONYMOUS), { reference_type: 'component', has_code: true, limit: 200 }) as any;
  const card = res.items.find((c: any) => c.id === id);
  assert.ok(card, 'approved component is listed');
  assert.equal(card.styling, 'css');
  assert.equal(card.preview.layout, 'center');
  assert.ok(card.difficulty);
  assert.ok(!res.items.some((c: any) => c.status && c.status !== 'approved'), 'drafts stay hidden from visitors');
});

test('the owner action copies the Uiverse pilot through the injected loader, asking only for the listed files', async () => {
  let asked: string[] | undefined;
  const r = await runOp(ctx(), 'copy-uiverse-pilot', { confirm: 'copy-uiverse-pilot' }, {
    migrate: async () => [], loadKit: async (_repo: string, files?: string[]) => { asked = files; return galaxy(MIT, 4); },
  }) as any;
  assert.deepEqual(asked, UIVERSE_PILOT.map((p) => p.path));
  assert.equal(r.created, 1, 'three were already there');
  assert.match(r.message, /review queue/);
});

const PEN = {
  pen_url: 'https://codepen.io/someone/pen/abcDEF', author: 'someone', name: 'Glow button', category: 'buttons',
  html: '<button class="glow" onclick="steal()">Buy now</button><script>steal()</script>',
  css: '.glow { box-shadow: 0 0 12px #0ff; } </style><script>x()</script>', confirm_public: true,
};

test('a public CodePen pen becomes a credited draft without its script, and the input is checked', async () => {
  const r = await importCodepen(ctx(curator), PEN);
  assert.equal(r.status, 'pending_review');
  const prov = (await db.query(`SELECT licence, attribution, source_url FROM provenance_records WHERE owner_id=$1`, [r.id])).rows[0];
  assert.equal(prov.licence, 'MIT');
  assert.equal(prov.source_url, 'https://codepen.io/someone/pen/abcDEF');
  assert.match(prov.attribution, /public CodePen by someone/);
  const l3 = await getComponentReference(ctx(), { component_id: r.id, detail_level: 3 }) as any;
  assert.ok(!/<script|onclick|steal|Buy now/i.test(l3.implementation.html));
  assert.match(l3.implementation.html, /box-shadow: 0 0 12px #0ff/);

  await assert.rejects(importCodepen(ctx(curator), { ...PEN, confirm_public: false }), /public/i);
  await assert.rejects(importCodepen(ctx(curator), { ...PEN, pen_url: 'https://evil.test/someone/pen/abc' }), /pen address/i);
  await assert.rejects(importCodepen(ctx(curator), { ...PEN, js: 'alert(1)' }));
  await assert.rejects(importCodepen(ctx(ANONYMOUS), PEN), /role|permission|sign in|forbidden/i);
});

test('Discover lists link-outs with our own words; drafts are hidden from visitors until reviewed', async () => {
  const added = await addLinkOut(ctx(curator), {
    name: 'Glass cards', url: 'https://studio.example/work/glass', author: 'Studio Example',
    description: 'Frosted cards that lift on hover, shown in a dark gallery.', tags: ['cards'],
  }, { inspect: false }) as any;
  const visitor = await listDiscover(ctx(ANONYMOUS), {});
  assert.ok(!visitor.items.some((c) => c.id === added.id), 'a draft is not public');
  const staff = await listDiscover(ctx(curator), { include_unapproved: 'true' });
  const draft = staff.items.find((c) => c.id === added.id)!;
  assert.equal(draft.status, 'pending_review');
  assert.equal(draft.site, 'studio.example');

  await review(ctx(curator), 'reference', added.id, 'approve');
  const after = await listDiscover(ctx(ANONYMOUS), { query: 'glass' });
  const card = after.items.find((c) => c.id === added.id)!;
  assert.equal(card.url, 'https://studio.example/work/glass');
  assert.equal(card.author, 'Studio Example');
  assert.match(card.description, /Frosted cards/);
  assert.match(card.credit!, /Link only; nothing is copied/);
  assert.ok(!('status' in card));
  assert.ok(!after.items.some((c) => /codepen|uiverse/.test(c.url)), 'open-licence imports are not link-outs');

  await assert.rejects(addLinkOut(ctx(curator), { name: 'x', url: 'javascript:alert(1)', description: 'long enough text' }));
  await assert.rejects(addLinkOut(ctx(curator), { name: 'x', url: 'https://a.test', description: 'short' }));
  await assert.rejects(addLinkOut(ctx(ANONYMOUS), { name: 'x', url: 'https://a.test', description: 'long enough text' }), /role|permission|sign in|forbidden/i);
});

test('a link preview keeps only the share image address and the frame rule, from a local fixture', async () => {
  let hits: string[] = [];
  const server = http.createServer((req, res) => {
    hits.push(req.url!);
    if (req.url === '/robots.txt') { res.end('User-agent: *\nDisallow: /private'); return; }
    if (req.url === '/work') {
      res.setHeader('content-type', 'text/html'); res.setHeader('x-frame-options', 'SAMEORIGIN');
      res.end('<html><head><meta property="og:image" content="/share.png"><title>Work</title></head><body>Secret words</body></html>');
      return;
    }
    if (req.url === '/open') { res.setHeader('content-type', 'text/html'); res.end('<html><head><meta property="og:image" content="javascript:alert(1)"></head></html>'); return; }
    res.statusCode = 404; res.end();
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const p = await inspectLinkOut(ctx(curator), `${base}/work`);
    assert.equal(p.image, `${base}/share.png`);
    assert.equal(p.frameable, false, 'X-Frame-Options stops the live view');
    assert.equal(p.embed, null);
    assert.ok(!JSON.stringify(p).includes('Secret'), 'nothing of the page itself is kept');

    const open = await inspectLinkOut(ctx(curator), `${base}/open`);
    assert.equal(open.image, null, 'only http(s) share images');
    assert.equal(open.frameable, false, 'a plain-http page is never framed');

    hits = [];
    const closed = await inspectLinkOut(ctx(curator), `${base}/private/x`);
    assert.match(closed.note!, /robots/);
    assert.deepEqual(hits, ['/robots.txt'], 'a page robots.txt closes is not fetched');

    const added = await addLinkOut(ctx(curator), { name: 'Fixture work', url: `${base}/work`, description: 'A local test page with a share image.' }) as any;
    assert.equal(added.preview.image, `${base}/share.png`);
    const staff = await listDiscover(ctx(curator), { include_unapproved: 'true', query: 'Fixture' });
    assert.equal(staff.items[0]!.preview.image, `${base}/share.png`);
    const again = await refreshLinkPreviews(ctx(curator), added.id);
    assert.equal(again.checked.length, 1);
    await assert.rejects(refreshLinkPreviews(ctx(ANONYMOUS), added.id), /curator/i);
  } finally { server.close(); }
});
