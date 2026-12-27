import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import ts from 'typescript';
import type { FastifyInstance } from 'fastify';
import { freshDb, TEST_DB_URL } from '../helpers/db.ts';
import type { Db } from '#core/db/index.ts';
import { loadConfig } from '#core/config.ts';
import { createStorage } from '#core/storage/index.ts';
import { SYSTEM, ANONYMOUS, type Actor } from '#core/context.ts';
import type { Runtime } from '#core/bootstrap.ts';
import { seedTaxonomy } from '#core/seed.ts';
import { addReferenceSet } from '#core/services/referenceSets.ts';
import { runKitPilot } from '#core/services/recreated.ts';
import { getComponentReference, getComponentCode, searchDesign } from '#core/services/retrieval.ts';
import { SOURCE_KITS } from '#core/recreate/sources.ts';
import { buildServer } from '../../apps/api/src/server.ts';

// Every component with code must come out as React that compiles. The kit is made up and held in
// memory; the showcase components are this project's own. Nothing here reaches another website.

const MIT = 'MIT License\n\nCopyright (c) 2026 Someone\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.';
const KIT_PAGES = [
  '<header class="bg-white"><div class="mx-auto flex h-16 items-center gap-8 px-4"><a class="block text-teal-600" href="#"><span class="sr-only">Home</span><svg class="h-8" viewBox="0 0 28 24" fill="none"><path d="M0 0h28v24H0z" fill="currentColor"/></svg></a><nav aria-label="Global"><ul class="flex items-center gap-6 text-sm"><li><a class="text-gray-500 transition hover:text-gray-500/75" href="#"> About </a></li></ul></nav></div></header>',
  '<form action="#" class="space-y-4"><label for="Email" class="block text-sm">Email</label><input type="email" id="Email" placeholder="you@example.com" class="mt-1 w-full"><label class="flex gap-2"><input type="checkbox" checked> <span>Keep me posted</span></label><textarea class="w-full" rows="4">Hello</textarea><select><option>One</option><option selected>Two</option></select><button type="submit" class="rounded bg-indigo-600 px-4 py-2 text-white" onclick="go()">Send</button></form>',
  '<section style="background-image: url(placeholder.svg); --gap: 2rem"><h2 class="text-3xl font-bold">Prices &amp; plans {yearly}</h2><p>Pay <strong>$20</strong> / month</p><img src="https://images.example/a.jpg" alt="A person"></section>',
];

let db: Db;
let rt: Runtime;
let app: FastifyInstance;
before(async () => {
  db = await freshDb();
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-code-'));
  const config = loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_CAPTURE_ENGINE: 'static', DIL_PUBLIC_READ: 'true', DIL_PUBLIC_URL: 'http://lib.test' });
  const storage = createStorage(config.storage);
  rt = { config, db, storage, ctx: (actor: Actor = SYSTEM) => ({ db, storage, config, actor }), close: async () => {} };
  await seedTaxonomy(rt.ctx());
  await addReferenceSet(rt.ctx(), 'showcase-reel', { shoot: false });
  const files = new Map<string, Buffer>([['LICENSE', Buffer.from(MIT)]]);
  SOURCE_KITS.hyperui!.pilot.slice(0, KIT_PAGES.length).forEach((item, i) => files.set(item.path, Buffer.from(`<!doctype html><html><body>${KIT_PAGES[i]}</body></html>`)));
  const run = await runKitPilot(rt.ctx(), 'hyperui', files, { limit: KIT_PAGES.length, shoot: false });
  assert.equal(run.created.length, KIT_PAGES.length);
  app = await buildServer(rt);
});
after(async () => { await app.close(); await db.end(); });

function compiles(id: string, jsx: string): void {
  const out = ts.transpileModule(jsx, { reportDiagnostics: true, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 }, fileName: 'C.jsx' });
  const errs = (out.diagnostics ?? []).map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n'));
  assert.deepEqual(errs, [], `${id} should compile as JSX:\n${jsx}`);
}

test('every component with code converts to React that compiles, and keeps its credit', async () => {
  const ids = (await db.query(`SELECT id FROM components WHERE manifest->'implementation'->>'html' IS NOT NULL ORDER BY id`)).rows.map((r) => r.id as string);
  assert.ok(ids.length >= 10, `expected the showcase and kit components, got ${ids.length}`);
  for (const id of ids) {
    const r = await getComponentCode(rt.ctx(), id, 'react') as any;
    assert.equal(r.available, true, id);
    assert.match(r.jsx, /export default function [A-Z]\w*\(\)/, id);
    assert.ok(!/<script|\bonclick=|\bonClick=|\bclass=/i.test(r.jsx), `${id} has no scripts, handlers or class=`);
    assert.match(r.jsx, /^\/\/ .*Licence: /, `${id} names its licence`);
    compiles(id, r.jsx);
    if (r.css) assert.match(r.jsx, new RegExp(`import '\\./${r.component_name}\\.css';`), id);
  }
});

test('the full record gives React, HTML or both on request', async () => {
  const id = (await db.query(`SELECT id FROM components WHERE manifest->'implementation'->>'html' IS NOT NULL ORDER BY id LIMIT 1`)).rows[0].id;
  const html = await getComponentReference(rt.ctx(), { component_id: id, detail_level: 3, include_code: true }) as any;
  assert.ok(html.implementation.html && !html.implementation.react, 'HTML is the default');
  const react = await getComponentReference(rt.ctx(), { component_id: id, detail_level: 3, include_code: true, code_format: 'react' }) as any;
  assert.ok(!react.implementation.html && react.implementation.react.jsx);
  const both = await getComponentReference(rt.ctx(), { component_id: id, detail_level: 3, include_code: true, code_format: 'both' }) as any;
  assert.ok(both.implementation.html && both.implementation.react.jsx);
});

test('drafts stay private: the code routes answer only for approved components', async () => {
  const id = (await db.query(`SELECT id FROM components WHERE manifest->'implementation'->>'html' IS NOT NULL ORDER BY id LIMIT 1`)).rows[0].id;
  const hidden = await app.inject({ method: 'GET', url: `/api/v1/components/${id}/react` });
  assert.equal(hidden.statusCode, 404);
  await db.query(`UPDATE components SET status='approved'`);

  const react = await app.inject({ method: 'GET', url: `/api/v1/components/${id}/react` });
  assert.equal(react.statusCode, 200);
  assert.equal(react.json().format, 'react');
  assert.ok(react.json().jsx);
  assert.ok(react.json().provenance.licence);
  const html = await app.inject({ method: 'GET', url: `/api/v1/components/${id}/code?format=html` });
  assert.equal(html.statusCode, 200);
  assert.ok(html.json().html);
  assert.equal(html.json().jsx, undefined);
  const bad = await app.inject({ method: 'GET', url: `/api/v1/components/${id}/code?format=vue` });
  assert.equal(bad.statusCode, 400);
  assert.equal((await app.inject({ method: 'GET', url: '/api/v1/components/CMP-9999/react' })).statusCode, 404);
});

test('has_code keeps only components with code', async () => {
  const last = (await db.query(`SELECT id FROM components ORDER BY id DESC LIMIT 1`)).rows[0].id as string;
  await db.query(`UPDATE components SET manifest = manifest #- '{implementation,html}' WHERE id=$1`, [last]);
  const all = await searchDesign(rt.ctx(ANONYMOUS), { reference_type: 'component', limit: 50 }) as any;
  const coded = await searchDesign(rt.ctx(ANONYMOUS), { reference_type: 'component', has_code: true, limit: 50 }) as any;
  assert.ok(coded.items.length > 0);
  assert.ok(coded.items.every((c: any) => c.has_code === true));
  assert.ok(all.items.some((c: any) => c.id === last), 'the one without code is still listed without the filter');
  assert.ok(!coded.items.some((c: any) => c.id === last), 'and left out with it');
  assert.equal(coded.items.length, all.items.length - 1);
  const viaApi = await app.inject({ method: 'GET', url: '/api/v1/components?has_code=true&limit=50' });
  assert.equal(viaApi.statusCode, 200);
  assert.equal(viaApi.json().items.length, coded.items.length);
});

test('llms.txt is a short map for agents, and llms-full.txt keeps the long index', async () => {
  const res = await app.inject({ method: 'GET', url: '/llms.txt', headers: { host: 'lib.test' } });
  assert.equal(res.statusCode, 200);
  assert.match(String(res.headers['content-type']), /^text\/plain/);
  const body = res.body;
  assert.match(body, /^# Design Library/);
  assert.ok(Buffer.byteLength(body) < 8 * 1024, `llms.txt is ${Buffer.byteLength(body)} bytes`);
  for (const want of ['## Start here', '## Rules', '/api/v1/premium?need=', 'search_premium', '/mcp', 'http://lib.test/api/v1/premium/design-skill', 'http://lib.test/llms-full.txt',
    'http://lib.test/demos/base.css', 'http://lib.test/demos/base.js', 'http://lib.test/demos/fonts/', 'inter-tight-latin-wght-normal.woff2', '/api/v1/premium/section-guide']) assert.ok(body.includes(want), want);
  // The read order: design skill, then catalogue, then samples, then search, then one piece.
  const at = (w: string) => body.indexOf(w);
  assert.ok(at('/api/v1/premium/design-skill') < at('/api/v1/premium/catalogue') && at('/api/v1/premium/catalogue') < at('/api/v1/premium/samples') && at('/api/v1/premium/samples') < at('/api/v1/premium/<key>/context'));
  assert.ok(!body.includes('## Components'));
  assert.ok(!/localhost/.test(body));
  const full = await app.inject({ method: 'GET', url: '/llms-full.txt', headers: { host: 'lib.test' } });
  assert.equal(full.statusCode, 200);
  assert.match(String(full.headers['content-type']), /^text\/plain/);
  for (const want of ['## Start here', '## Premium pieces', '## Rules', '/api/v1/premium/design-skill', '/api/v1/premium/record-wall/context']) assert.ok(full.body.includes(want), want);
  assert.match(full.body, /\/demos\/[a-z-]+\.html/);
  assert.ok(Buffer.byteLength(full.body) > Buffer.byteLength(body) * 4);
});

test('the design skill: Markdown with the numbered steps and the critique checklist, a SKILL.md variant and /design-skill.md', async () => {
  const res = await app.inject({ method: 'GET', url: '/api/v1/premium/design-skill', headers: { host: 'lib.test' } });
  assert.equal(res.statusCode, 200);
  assert.match(String(res.headers['content-type']), /^text\/markdown/);
  const md = res.body;
  assert.match(md, /^# Design like a designer/);
  for (let i = 1; i <= 10; i++) assert.match(md, new RegExp(`^## ${i}\\. `, 'm'), `step ${i}`);
  for (const want of ['## 8. Make it complete', '## 9. Critique before you finish', 'href="#"', '404', 'http://lib.test/api/v1/premium/site-checklist', 'Hair and beauty salon', 'Link check:', 'This site is for', 'calm', 'moderate', 'bold', 'Quiet. Quick. Electric.', 'Why altering beats copying', 'AI slop', 'prefers-reduced-motion',
    '4.5:1', 'credit_line', 'http://lib.test/api/v1/premium/section-guide', 'http://lib.test/api/v1/premium/catalogue', 'http://lib.test/api/v1/premium/samples']) assert.ok(md.includes(want), want);
  // The critique is a numbered checklist of at least ten lines.
  const critique = md.slice(md.indexOf('## 9.'), md.indexOf('## 10.'));
  assert.ok((critique.match(/^\d+\. \*\*/gm) ?? []).length >= 10);
  const skill = await app.inject({ method: 'GET', url: '/api/v1/premium/design-skill?format=skill', headers: { host: 'lib.test' } });
  assert.equal(skill.statusCode, 200);
  assert.match(skill.body, /^---\nname: design-library-designer\ndescription: ".+"\n---\n/);
  assert.ok(skill.body.includes('## 9. Critique before you finish'));
  // The completeness step comes before the critique, and the critique checks it.
  assert.ok(md.indexOf('## 8. Make it complete') < md.indexOf('## 9. Critique'));
  assert.match(critique, /\*\*Complete:\*\*/);
  const alias = await app.inject({ method: 'GET', url: '/design-skill.md', headers: { host: 'lib.test' } });
  assert.equal(alias.statusCode, 200);
  assert.equal(alias.body, md);
  const guide = await app.inject({ method: 'GET', url: '/api/v1/premium/section-guide', headers: { host: 'lib.test' } });
  assert.equal(guide.statusCode, 200);
  for (const want of ['DEMO.vscroll', '## Shared files', 'http://lib.test/demos/base.css', 'http://lib.test/demos/fonts/']) assert.ok(guide.body.includes(want), want);
});

test('the site checklist: Markdown with every field, one field with ?field=, JSON with ?format=json, 404 for an unknown field', async () => {
  const res = await app.inject({ method: 'GET', url: '/api/v1/premium/site-checklist', headers: { host: 'lib.test' } });
  assert.equal(res.statusCode, 200);
  assert.match(String(res.headers['content-type']), /^text\/markdown/);
  assert.match(res.body, /^# What a complete site needs/);
  for (const want of ['## Every site', '## How to check', '## By field', 'href="#"', '404 page', 'privacy and cookies', 'meta description', 'skip link', 'Link check:', 'Form run:', 'http://lib.test/api/v1/premium/site-checklist?field=']) assert.ok(res.body.includes(want), want);
  for (const id of ['salon', 'restaurant', 'pub', 'law', 'medical', 'architecture', 'events', 'automotive', 'hotel', 'gym', 'accountant', 'school', 'shop']) assert.ok(res.body.includes(`(\`${id}\`)`), id);

  const salon = await app.inject({ method: 'GET', url: '/api/v1/premium/site-checklist?field=salon', headers: { host: 'lib.test' } });
  assert.equal(salon.statusCode, 200);
  assert.ok(salon.body.includes('## This field') && salon.body.includes('### Hair and beauty salon (`salon`)') && salon.body.includes('patch test'));
  assert.ok(!salon.body.includes('## By field') && !salon.body.includes('(`law`)'), 'only the salon list');
  assert.ok(salon.body.includes('## Every site'), 'the general list stays');
  // A business word finds its field.
  const dental = await app.inject({ method: 'GET', url: '/api/v1/premium/site-checklist?field=dental%20clinic', headers: { host: 'lib.test' } });
  assert.ok(dental.body.includes('(`medical`)'));

  const json = (await app.inject({ method: 'GET', url: '/api/v1/premium/site-checklist?format=json' })).json();
  assert.ok(json.general.length >= 6 && json.checks.length >= 4);
  assert.equal(json.total, json.fields.length);
  assert.ok(json.fields.length >= 13);
  const one = (await app.inject({ method: 'GET', url: '/api/v1/premium/site-checklist?field=cafe&format=json' })).json();
  assert.equal(one.field.id, 'restaurant');
  assert.ok(one.field.pages.some((p: string) => /Menu/.test(p)) && one.field.essentials.some((e: string) => /allergen/.test(e)));
  assert.equal(one.fields, undefined);

  const unknown = await app.inject({ method: 'GET', url: '/api/v1/premium/site-checklist?field=spaceship' });
  assert.equal(unknown.statusCode, 404);
  assert.ok(unknown.json().fields.some((f: any) => f.id === 'salon'));
});

test('a context bundle links the shared text instead of repeating it, and carries a credit line', async () => {
  // clip-path-reveal is the car sample's opening piece; before the slim-down its bundle was 10,562 bytes.
  const res = await app.inject({ method: 'GET', url: '/api/v1/premium/clip-path-reveal/context', headers: { host: 'lib.test' } });
  assert.equal(res.statusCode, 200);
  const body = res.body;
  assert.ok(Buffer.byteLength(body) < 10562 - 1500, `${Buffer.byteLength(body)} bytes`);
  assert.ok(!body.includes('## Using a piece as a section'), 'the section guide is linked, not repeated');
  assert.ok(body.includes('http://lib.test/api/v1/premium/section-guide') && body.includes('http://lib.test/api/v1/premium/design-skill'));
  assert.match(body, /^Credit line \(keep it in the page footer\): Idea: .+\. Our own code and art, Design Library\.$/m);
  assert.ok(body.includes('```html') && body.includes('```js'), 'the code stays');
  const found = (await app.inject({ method: 'GET', url: '/api/v1/premium?need=pricing&limit=3' })).json();
  assert.ok(found.items.length > 0 && found.items.every((it: any) => typeof it.credit_line === 'string' && it.credit_line.startsWith('Idea: ')));
  const list = (await app.inject({ method: 'GET', url: '/api/v1/premium' })).json();
  assert.ok(list.items.every((it: any) => typeof it.credit_line === 'string'));
});

test('Copy for AI: GET /api/v1/premium/:key/context gives one piece as Markdown with its code, and 404 for anything else', async () => {
  const res = await app.inject({ method: 'GET', url: '/api/v1/premium/record-wall/context', headers: { host: 'lib.test' } });
  assert.equal(res.statusCode, 200);
  assert.match(String(res.headers['content-type']), /^text\/markdown/);
  const body = res.body;
  assert.match(body, /^# Record wall/);
  for (const want of ['http://lib.test/demos/record-wall.html', '## When to use', '## Patterns', '## What happens', '## Credit', '## Looks', '## Code',
    'http://lib.test/frames/record-wall-1.jpg', 'http://lib.test/demos/record-wall.html?v=6', '```html', '```js', 'instagram.com/reel/', 'base.js']) assert.ok(body.includes(want), want);
  assert.ok(body.includes('data-hint="Point at a sleeve"'), 'the page html is included');
  for (const url of ['/api/v1/premium/not-a-piece/context', '/api/v1/premium/..%2F..%2Fpackage/context', '/api/v1/premium/patterns/context']) {
    const r = await app.inject({ method: 'GET', url, headers: { host: 'lib.test' } });
    assert.equal(r.statusCode, 404, url);
    assert.equal(r.json().error.code, 'not_found', url);
  }
  // The listing points to it and carries the steps and still frames.
  const list = await app.inject({ method: 'GET', url: '/api/v1/premium' });
  const wall = list.json().items.find((d: any) => d.key === 'record-wall');
  assert.equal(wall.context_url, '/api/v1/premium/record-wall/context');
  assert.ok(wall.steps.length >= 3 && wall.frames.length === 4);
  const found = await app.inject({ method: 'GET', url: '/api/v1/premium?need=pricing&section=pricing&limit=50' });
  // section= is a canonical section now: every item has it among section_ids (its own names may say "plans").
  assert.ok(found.json().items.length > 0 && found.json().items.every((d: any) => d.section_ids.includes('pricing') && d.frames.length === 4));
  const sections = (await app.inject({ method: 'GET', url: '/api/v1/premium/sections' })).json();
  assert.ok(sections.items.some((s: any) => s.id === 'how-it-works' && s.count > 0) && sections.items.find((s: any) => s.id === 'schedule').count >= 1);
  const none = (await app.inject({ method: 'GET', url: '/api/v1/premium?need=zzzz%20qqqq' })).json();
  assert.equal(none.total, 0);
  assert.ok(none.suggest && none.suggest.text.length > 0);
  const llms = await app.inject({ method: 'GET', url: '/llms-full.txt', headers: { host: 'lib.test' } });
  assert.ok(llms.body.includes('/api/v1/premium/record-wall/context'));
});

test('the Premium catalogue, the types and the type filter tell an agent how many pieces of each kind there are', async () => {
  const { PREMIUM_DEMOS } = await import('#core/recreate/premiumDemos.ts');
  const md = await app.inject({ method: 'GET', url: '/api/v1/premium/catalogue', headers: { host: 'lib.test' } });
  assert.equal(md.statusCode, 200);
  assert.match(md.headers['content-type'] as string, /text\/markdown/);
  for (const want of [`# Premium catalogue (${PREMIUM_DEMOS.length} pieces)`, '## By type', '## Every piece', '## How to choose', '`record-wall`', 'http://lib.test/api/v1/premium/<key>/context']) assert.ok(md.body.includes(want), want);
  const json = await app.inject({ method: 'GET', url: '/api/v1/premium/catalogue?format=json' });
  const c = json.json();
  assert.equal(c.total, PREMIUM_DEMOS.length);
  assert.equal(c.pieces.length, PREMIUM_DEMOS.length);
  const card = c.by_type.find((t: any) => t.id === 'card');
  assert.ok(card.count >= 5);

  const types = await app.inject({ method: 'GET', url: '/api/v1/premium/types' });
  assert.equal(types.statusCode, 200);
  const cardType = types.json().items.find((t: any) => t.id === 'card');
  assert.equal(cardType.count, card.count);
  assert.equal(cardType.pieces.length, card.count);

  const filtered = await app.inject({ method: 'GET', url: '/api/v1/premium?type=card' });
  const f = filtered.json();
  assert.equal(f.total, card.count);
  assert.equal(f.shown, f.items.length);
  assert.ok(f.items.every((it: any) => it.types.includes('card')));
  assert.equal(f.library.pieces, PREMIUM_DEMOS.length);
  const page = (await app.inject({ method: 'GET', url: '/api/v1/premium?need=card&limit=3' })).json();
  assert.ok(page.total > 3 && page.shown === 3 && page.offset === 0 && page.next_offset === 3);
  assert.match(page.more, /offset=3/);
  const next = (await app.inject({ method: 'GET', url: '/api/v1/premium?need=card&limit=3&offset=3' })).json();
  assert.equal(next.offset, 3);
  assert.ok(!next.items.some((it: any) => page.items.some((p: any) => p.key === it.key)));
  // Every listing carries the types, and llms-full.txt points to the catalogue near the top.
  const list = (await app.inject({ method: 'GET', url: '/api/v1/premium' })).json();
  assert.ok(list.items.every((it: any) => Array.isArray(it.types)) && list.types.length > 10);
  const flat = (await app.inject({ method: 'GET', url: '/api/v1/premium?flat=1' })).json();
  assert.ok(flat.items.every((it: any) => Array.isArray(it.types)));
  const llms = await app.inject({ method: 'GET', url: '/llms-full.txt', headers: { host: 'lib.test' } });
  const at = llms.body.indexOf('/api/v1/premium/catalogue');
  assert.ok(at > 0 && at < llms.body.indexOf('## Premium pieces'));
});
