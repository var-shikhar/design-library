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
import { listDiscover, addLinkOut, addGalleryPicks, syncGalleryPicks, describePick, GallerySyncBusy } from '#core/services/discover.ts';
import { review } from '#core/services/curation.ts';
import { runOp } from '#core/services/ops.ts';
import { ONE_PAGE_LOVE } from '#core/recreate/galleryPicks.ts';
import { GALLERIES, GALLERY_PICK_COUNT, GENRE_NAMES } from '#core/recreate/galleries.ts';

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

test('the picks lists are clean: https addresses, no gallery tracking marker, no repeats, every genre named', () => {
  assert.ok(ONE_PAGE_LOVE.picks.length >= 100);
  const all = new Set<string>();
  for (const g of Object.values(GALLERIES)) {
    const seen = new Set<string>();
    for (const p of g.picks) {
      assert.match(p.url, /^https:\/\//, p.name);
      assert.doesNotMatch(p.url, /[?&](ref|utm_[a-z]+)=/i, `${p.name} keeps a tracking marker`);
      if (g.site) assert.ok(!p.url.toLowerCase().includes(new URL(g.site).hostname.replace(/^www\./, '')), `${p.name} points at the gallery itself`);
      if (p.review) assert.match(p.review, /^[a-z0-9]+([-/][a-z0-9]+)*$/, p.name);
      const key = p.url.toLowerCase().replace(/^https:\/\/(www\.)?/, '').replace(/\/+$/, '');
      assert.ok(!seen.has(key), `repeated ${p.url} in ${g.name}`);
      seen.add(key); all.add(key);
      for (const x of p.genres) assert.ok(GENRE_NAMES[x], `no plain name for genre ${x}`);
      const d = describePick(g, p);
      assert.ok(d.length >= 10 && d.length <= 600);
    }
  }
  assert.equal(GALLERY_PICK_COUNT, all.size);
});

test('adding the picks makes credited drafts, and the default run approves them so visitors see them', async () => {
  // A site already in Discover is skipped, whatever its trailing slash or www.
  const first = ONE_PAGE_LOVE.picks[0]!;
  await addLinkOut(ctx(curator), { name: 'Added by hand', url: first.url.replace(/\/?$/, '/'), description: 'A curator added this one before the gallery run.' }, { inspect: false });

  const run = await addGalleryPicks(ctx(curator), ONE_PAGE_LOVE.key, { approve: false });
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

  // The default run approves this gallery's waiting cards (the owner asked for no review step on
  // reference cards); the card a curator added by hand is left for its own review.
  const again = await addGalleryPicks(ctx(curator), ONE_PAGE_LOVE.key);
  assert.equal(again.created.length, 0);
  assert.equal(again.existing.length, ONE_PAGE_LOVE.picks.length);
  assert.equal(again.approved.length, run.created.length);
  const live = await listDiscover(ctx(ANONYMOUS), { tag: 'one-page-love', limit: 200 });
  assert.equal(live.total, run.created.length);
  assert.equal(live.items.find((c) => c.name === second.name)?.found_on?.name, 'One Page Love');
  const hand = (await db.query(`SELECT status FROM "references" WHERE title='Added by hand'`)).rows[0];
  assert.equal(hand.status, 'pending_review');
  const events = (await db.query(`SELECT count(*)::int AS n FROM review_events WHERE target_id=$1 AND to_status='approved'`, [card.id])).rows[0];
  assert.equal(events.n, 1, 'each approval is recorded');

  // The full sync adds the other galleries once; a sync after that changes nothing.
  const all = await syncGalleryPicks(ctx(curator));
  assert.equal(all.reduce((n, r) => n + r.failed.length, 0), 0, JSON.stringify(all.flatMap((r) => r.failed)));
  const lapa = await listDiscover(ctx(ANONYMOUS), { tag: 'lapa-ninja', limit: 1 });
  assert.ok(lapa.total > 0, 'other galleries go live too');
  assert.equal(lapa.items[0]?.found_on?.name, 'Lapa Ninja');
  const third = await syncGalleryPicks(ctx(curator));
  assert.equal(third.reduce((n, r) => n + r.created.length + r.approved.length, 0), 0, 'a later run changes nothing');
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

test('only one sync runs at a time, and Discover shows one card per site', async () => {
  // Two servers starting together (old and new during a deploy): one runs, the other is told to wait.
  const runs = await Promise.allSettled([syncGalleryPicks(ctx(curator)), syncGalleryPicks(ctx(curator))]);
  assert.equal(runs.filter((r) => r.status === 'fulfilled').length, 1);
  const lost = runs.find((r) => r.status === 'rejected') as PromiseRejectedResult;
  assert.ok(lost.reason instanceof GallerySyncBusy);
  // The lease is given back, so the next run goes ahead.
  assert.ok(Array.isArray(await syncGalleryPicks(ctx(curator))));

  // A site added twice (as the old race did) shows once.
  const a = await addLinkOut(ctx(curator), { name: 'Twice Studio', url: 'https://twice.test/', description: 'A site that was added two times.' }, { inspect: false });
  const b = await addLinkOut(ctx(curator), { name: 'Twice Studio', url: 'https://twice.test/', description: 'A site that was added two times.' }, { inspect: false });
  for (const c of [a, b]) await review(ctx(curator), 'reference', c.id, 'approve', 'test');
  const seen = await listDiscover(ctx(ANONYMOUS), { query: 'Twice Studio' });
  assert.equal(seen.total, 1);
  assert.equal(seen.items.length, 1);
  assert.equal(seen.items[0]!.id, a.id, 'the older card is the one shown');
});

test('the premium dry run reports keep and hide with reasons, and changes nothing', async () => {
  const { premiumDryRun } = await import('#core/services/discoverQuality.ts');
  const before = await db.query(`SELECT id, status, updated_at FROM "references" ORDER BY id`);
  const out = await premiumDryRun(ctx(ANONYMOUS), { sample: 5 });
  assert.equal(out.dry_run, true);
  assert.equal(out.keep + out.hide, out.total);
  assert.ok(out.kept_sample.length <= 5 && out.hidden_sample.length <= 5);
  for (const c of [...out.kept_sample, ...out.hidden_sample]) assert.ok(c.why.length > 10);
  const after = await db.query(`SELECT id, status, updated_at FROM "references" ORDER BY id`);
  assert.deepEqual(after.rows, before.rows);
});

test('the premium filter archives weak cards once, a restore sticks, and a sync does not add them back', async () => {
  const { applyPremiumFilter } = await import('#core/services/discoverQuality.ts');
  const weak = await addLinkOut(ctx(curator), { name: 'Builder Template', url: 'https://some-template.webflow.io/', description: 'A template site on a builder address.' }, { inspect: false });
  const fine = await addLinkOut(ctx(curator), { name: 'Builder Brand', url: 'https://cared-for.webflow.io/', description: 'A builder address that still looks cared for.' }, { inspect: false });
  for (const id of [weak.id, fine.id]) await review(ctx(curator), 'reference', id, 'approve', 'test');
  await db.query(`UPDATE "references" SET analysis = jsonb_set(analysis, '{link_preview}', $2::jsonb) WHERE id=$1`, [weak.id, JSON.stringify({ image: null, frameable: false, checked_at: '2026-12-18T00:00:00Z' })]);
  await db.query(`UPDATE "references" SET analysis = jsonb_set(analysis, '{link_preview}', $2::jsonb) WHERE id=$1`, [fine.id, JSON.stringify({ image: 'https://cdn.example/og.png', frameable: false, checked_at: '2026-12-18T00:00:00Z' })]);
  const first = await applyPremiumFilter(ctx());
  assert.ok(first.archived.builder >= 1);
  const status = async (id: string) => (await db.query(`SELECT status FROM "references" WHERE id=$1`, [id])).rows[0].status;
  assert.equal(await status(weak.id), 'archived');
  assert.equal(await status(fine.id), 'approved');
  await review(ctx(curator), 'reference', weak.id, 'restore');
  await review(ctx(curator), 'reference', weak.id, 'approve', 'owner wants it back');
  const second = await applyPremiumFilter(ctx());
  assert.equal(await status(weak.id), 'approved');
  assert.ok(second.skipped_restored >= 1);
  const urls = (await db.query(`SELECT count(*)::int AS n FROM "references" WHERE url = 'https://some-template.webflow.io/'`)).rows[0].n;
  assert.equal(urls, 1);
  const dry = (await import('#core/services/discoverQuality.ts')).premiumDryRun;
  assert.equal((await dry(ctx(ANONYMOUS))).last_run !== null, true);
});

test('a Discover card whose site is already in Premium is hidden as in_premium, and stays hidden after a restore', async () => {
  const { applyPremiumFilter, premiumDryRun } = await import('#core/services/discoverQuality.ts');
  const dup = await addLinkOut(ctx(curator), { name: 'Cosmos', url: 'https://www.cosmos.so/', description: 'A picture search site whose idea is already a Premium piece.' }, { inspect: false });
  const other = await addLinkOut(ctx(curator), { name: 'Unrelated studio', url: 'https://unrelated-studio.example/', description: 'A studio site with no Premium piece.' }, { inspect: false });
  for (const id of [dup.id, other.id]) await review(ctx(curator), 'reference', id, 'approve', 'test');
  const live = JSON.stringify({ image: 'https://cdn.example/og.png', frameable: false, checked_at: '2026-12-18T00:00:00Z' });
  for (const id of [dup.id, other.id]) await db.query(`UPDATE "references" SET analysis = jsonb_set(analysis, '{link_preview}', $2::jsonb) WHERE id=$1`, [id, live]);
  const dry = await premiumDryRun(ctx(ANONYMOUS), { sample: 50 });
  assert.ok(dry.hide_by_reason.in_premium >= 1);
  assert.ok(dry.hidden_sample.some((c) => c.id === dup.id && c.reason === 'in_premium' && /Search cloud/.test(c.why)));
  const status = async (id: string) => (await db.query(`SELECT status FROM "references" WHERE id=$1`, [id])).rows[0].status;
  const first = await applyPremiumFilter(ctx());
  assert.ok(first.archived.in_premium >= 1);
  assert.equal(await status(dup.id), 'archived');
  assert.equal(await status(other.id), 'approved');
  assert.equal((await listDiscover(ctx(ANONYMOUS), { query: 'Cosmos' })).items.some((c: any) => c.id === dup.id), false);
  // Restored by hand, it is still a duplicate of Premium, so the next start hides it again.
  await review(ctx(curator), 'reference', dup.id, 'restore');
  await review(ctx(curator), 'reference', dup.id, 'approve', 'restored');
  const second = await applyPremiumFilter(ctx());
  assert.equal(await status(dup.id), 'archived');
  assert.ok(second.archived.in_premium >= 1);
});

test('a Discover card that is not a gallery link-out is hidden as in_premium too, and only by the site rules', async () => {
  const { applyPremiumFilter } = await import('#core/services/discoverQuality.ts');
  const reel = await addLinkOut(ctx(curator), { name: 'Lusion (studio site)', url: 'https://lusion.co', description: 'A studio site credited in a reel; its idea is a Premium piece.' }, { inspect: false });
  const plain = await addLinkOut(ctx(curator), { name: 'Old reel studio', url: 'https://old-reel-studio.example/', description: 'A studio site from a reel with no Premium piece and no preview.' }, { inspect: false });
  for (const id of [reel.id, plain.id]) {
    await review(ctx(curator), 'reference', id, 'approve', 'test');
    await db.query(`UPDATE "references" SET tags = array_remove(tags, 'link-out') || ARRAY['3d','studio'] WHERE id=$1`, [id]);
  }
  const status = async (id: string) => (await db.query(`SELECT status FROM "references" WHERE id=$1`, [id])).rows[0].status;
  const run = await applyPremiumFilter(ctx());
  assert.ok(run.archived.in_premium >= 1);
  assert.equal(await status(reel.id), 'archived');
  // No preview and no gallery position: a link-out would be judged on these, but a reel card is kept.
  assert.equal(await status(plain.id), 'approved');
  const { premiumDryRun } = await import('#core/services/discoverQuality.ts');
  const now = (await premiumDryRun(ctx(ANONYMOUS))).hidden_now;
  assert.ok(now.in_premium.some((c) => c.id === reel.id));
  assert.equal(now.by_reason.in_premium, now.in_premium.length);
});
