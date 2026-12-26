import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judgeCard, spread, positionKey } from '#core/services/discoverQuality.ts';
import { LAPA_POSITION } from '#core/recreate/galleryPositions.ts';

// The premium filter judges only stored facts; nothing here reaches another website.
const pos: Record<string, [string, number, number]> = {
  'old-shop.example': ['E-commerce', 36, 41],
  'new-shop.example': ['E-commerce', 3, 41],
  'small-cat.example': ['Fintech', 4, 4],
};
const live = { image: 'https://cdn.example/og.png', checked_at: '2026-12-18T00:00:00Z' };
const bare = { image: null, checked_at: '2026-12-18T00:00:00Z' };

test('a broken or closed site is hidden as dead', () => {
  assert.equal(judgeCard({ url: 'https://gone.example/', tags: [], preview: { note: 'The page answered HTTP 404.' } }, pos).reason, 'dead');
  assert.equal(judgeCard({ url: 'https://gone.example/', tags: [], preview: { note: 'The page answered HTTP 503.' } }, pos).reason, 'dead');
  assert.equal(judgeCard({ url: 'https://gone.example/', tags: [], preview: { note: 'The page could not be read just now.' } }, pos).reason, 'dead');
});

test('a site that only blocks robots or automated checks is kept', () => {
  assert.equal(judgeCard({ url: 'https://walled.example/', tags: [], preview: { note: 'The page answered HTTP 403.' } }, pos).verdict, 'keep');
  assert.equal(judgeCard({ url: 'https://walled.example/', tags: [], preview: { note: 'The site asks robots not to read this page, so only the link is shown.' } }, pos).verdict, 'keep');
});

test('a free builder address is hidden only when it also publishes no share image', () => {
  const v = judgeCard({ url: 'https://drams.framer.website/', tags: [], preview: bare }, pos);
  assert.equal(v.reason, 'builder');
  assert.match(v.why, /framer\.website/);
  assert.equal(judgeCard({ url: 'https://drams.framer.website/', tags: [], preview: live }, pos).verdict, 'keep');
  assert.equal(judgeCard({ url: 'https://framer.website.example.com/', tags: [], preview: bare }, pos).verdict, 'keep');
});

test('an older listing is hidden only when weak too; a short category is never judged by age', () => {
  const old = judgeCard({ url: 'https://www.old-shop.example/?ref=lapaninja', tags: [], preview: bare }, pos);
  assert.equal(old.reason, 'old');
  assert.match(old.why, /page 36 of 41/);
  assert.equal(judgeCard({ url: 'https://old-shop.example/', tags: [], preview: live }, pos).verdict, 'keep');
  assert.equal(judgeCard({ url: 'https://old-shop.example/', tags: [], preview: null }, pos).verdict, 'keep');
  assert.equal(judgeCard({ url: 'https://old-shop.example/', tags: [], preview: { note: 'The page answered HTTP 403.' } }, pos).verdict, 'keep');
  assert.equal(judgeCard({ url: 'https://new-shop.example/', tags: [], preview: bare }, pos).verdict, 'keep');
  assert.equal(judgeCard({ url: 'https://small-cat.example/', tags: [], preview: bare }, pos).verdict, 'keep');
});

test('3D sites are kept unless the link is dead', () => {
  assert.equal(judgeCard({ url: 'https://old-shop.example/', tags: ['3d'], preview: bare }, pos).verdict, 'keep');
  assert.equal(judgeCard({ url: 'https://x.webflow.io/', tags: ['3d'], preview: bare }, pos).verdict, 'keep');
  assert.equal(judgeCard({ url: 'https://old-shop.example/', tags: ['3d'], preview: { note: 'The page answered HTTP 410.' } }, pos).reason, 'dead');
});

test('an unchecked card with no warning signs is kept and marked unchecked', () => {
  const v = judgeCard({ url: 'https://fresh.example/', tags: [], preview: null }, pos);
  assert.deepEqual([v.verdict, v.checked], ['keep', false]);
});

test('spread samples evenly and the position table is well formed', () => {
  assert.deepEqual(spread([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 5), [0, 2, 4, 6, 8]);
  assert.deepEqual(spread([1, 2], 5), [1, 2]);
  assert.equal(positionKey('https://www.A.com/?ref=x'), 'a.com');
  for (const [k, [cat, page, pages]] of Object.entries(LAPA_POSITION)) {
    assert.equal(k, positionKey(k), k);
    assert.ok(cat && page >= 1 && page <= pages, `${k}: ${page}/${pages}`);
  }
});

test('a site on the taken-over list is always hidden, even when its page looks live', () => {
  const v = judgeCard({ url: 'https://www.marcoicecream.com/', tags: ['3d'], preview: live }, pos);
  assert.equal(v.verdict, 'hide');
  assert.equal(v.reason, 'taken_over');
  assert.match(v.why, /gambling/);
});
