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
import { listDiscover, addLinkOut, addGalleryPicks, describePick } from '#core/services/discover.ts';
import { review } from '#core/services/curation.ts';
import { runOp } from '#core/services/ops.ts';
import { ONE_PAGE_LOVE, GENRE_NAMES } from '#core/recreate/galleryPicks.ts';

// Gallery picks: sites featured on One Page Love become their own Discover cards with a credit.
// Previews are not checked here, so nothing in this file reaches another website.

let db: Db;
let ctx: (a?: Actor) => Ctx;
const curator: Actor = { id: 'curator-1', role: 'curator', kind: 'user' } as Actor;

before(async () => {
  db = await freshDb();
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-gal-'));
  const config = loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_CAPTURE_ENGINE: 'static', DIL_PUBLIC_READ: 'true' });
  const storage = createStorage(config.storage);
  ctx = (actor: Actor = SYSTEM) => ({ db, storage, config, actor });
  await seedTaxonomy(ctx());
});
after(async () => { await db.end(); });

test('the picks list is clean: https addresses, no gallery tracking marker, no repeats, every genre named', () => {
  const seen = new Set<string>();
  assert.ok(ONE_PAGE_LOVE.picks.length >= 100);
  for (const p of ONE_PAGE_LOVE.picks) {
    assert.match(p.url, /^https:\/\//, p.name);
    assert.doesNotMatch(p.url, /ref=onepagelove|onepagelove\.com/, p.name);
    assert.match(p.review, /^[a-z0-9]+(-[a-z0-9]+)*$/, p.name);
    const key = p.url.toLowerCase().replace(/\/+$/, '');
    assert.ok(!seen.has(key), `repeated ${p.url}`);
    seen.add(key);
    for (const g of p.genres) assert.ok(GENRE_NAMES[g], `no plain name for genre ${g}`);
    const d = describePick(ONE_PAGE_LOVE, p);
    assert.ok(d.length >= 10 && d.length <= 600);
  }
});

test('adding the picks makes credited drafts, hidden from visitors, and a second run adds nothing', async () => {
  // A site already in Discover is skipped, whatever its trailing slash or www.
  const first = ONE_PAGE_LOVE.picks[0]!;
  await addLinkOut(ctx(curator), { name: 'Added by hand', url: first.url.replace(/\/?$/, '/'), description: 'A curator added this one before the gallery run.' }, { inspect: false });

  const run = await addGalleryPicks(ctx(curator), ONE_PAGE_LOVE.key);
  assert.equal(run.failed.length, 0, JSON.stringify(run.failed));
  assert.equal(run.existing.length, 1);
  assert.equal(run.created.length, ONE_PAGE_LOVE.picks.length - 1);

  const visitor = await listDiscover(ctx(ANONYMOUS), { tag: 'one-page-love' });
  assert.equal(visitor.total, 0, 'drafts are not public');

  const staff = await listDiscover(ctx(curator), { include_unapproved: 'true', tag: 'one-page-love', limit: 200 });
  assert.equal(staff.total, run.created.length);
  const second = ONE_PAGE_LOVE.picks[1]!;
  const card = staff.items.find((c) => c.name === second.name)!;
  assert.equal(card.url, second.url);
  assert.equal(card.status, 'pending_review');
  assert.deepEqual(card.found_on, { name: 'One Page Love', url: `https://onepagelove.com/${second.review}` });
  assert.match(card.credit ?? '', /Found on One Page Love \(https:\/\/onepagelove\.com\//);
  assert.match(card.description, /featured on One Page Love/);
  assert.ok(card.tags.includes('link-out') && card.tags.includes('one-page-love'));
  assert.equal(card.preview.image, null, 'no preview is fetched during the run');

  const prov = (await db.query(`SELECT licence, permission_status FROM provenance_records WHERE owner_id=$1`, [card.id])).rows[0];
  assert.equal(prov.permission_status, 'not_granted');

  // Paging: the total stays the same and the pages do not overlap.
  const p1 = await listDiscover(ctx(curator), { include_unapproved: 'true', tag: 'one-page-love', limit: 10 });
  const p2 = await listDiscover(ctx(curator), { include_unapproved: 'true', tag: 'one-page-love', limit: 10, offset: 10 });
  assert.equal(p1.total, staff.total);
  assert.equal(p1.items.length, 10);
  assert.ok(!p2.items.some((c) => p1.items.some((d) => d.id === c.id)));

  // A person approves one; only then can a visitor see it.
  await review(ctx(curator), 'reference', card.id, 'approve');
  const after1 = await listDiscover(ctx(ANONYMOUS), { tag: 'one-page-love' });
  assert.equal(after1.total, 1);
  assert.equal(after1.items[0]!.found_on?.name, 'One Page Love');

  const again = await addGalleryPicks(ctx(curator), ONE_PAGE_LOVE.key);
  assert.equal(again.created.length, 0);
  assert.equal(again.existing.length, ONE_PAGE_LOVE.picks.length);
});

test('the owner action needs its typed name, and a visitor cannot add picks', async () => {
  await assert.rejects(runOp(ctx(), 'add-gallery-picks', { confirm: 'nope' }, { migrate: async () => [] }), /Type "add-gallery-picks"/);
  const r: any = await runOp(ctx(), 'add-gallery-picks', { confirm: 'add-gallery-picks' }, { migrate: async () => [] });
  assert.equal(r.ok, true);
  assert.equal(r.created, 0, 'everything was added by the test before');
  await assert.rejects(addGalleryPicks(ctx(ANONYMOUS), ONE_PAGE_LOVE.key));
  await assert.rejects(addGalleryPicks(ctx(curator), 'no-such-gallery'), /not found|Gallery/i);
  await assert.rejects(addLinkOut(ctx(curator), { name: 'x', url: 'https://a.test', description: 'long enough text', found_on: { name: 'Bad', url: 'javascript:alert(1)' } }));
});
