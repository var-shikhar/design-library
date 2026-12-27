import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PREMIUM_DEMOS, PREMIUM_GUIDE, premiumCredit, searchPremium } from '../../packages/core/src/recreate/premiumDemos.ts';
import { PREMIUM_TYPES, PREMIUM_TYPE_OF, premiumTypeIndex, premiumTypesInQuery, premiumTypesOf } from '../../packages/core/src/recreate/premiumTypes.ts';
import { premiumCatalogueJson, premiumCatalogueMarkdown } from '../../packages/core/src/recreate/premiumCatalogue.ts';
import { premiumSectionsOf } from '../../packages/core/src/recreate/premiumSections.ts';
import { premiumContext } from '../../packages/core/src/recreate/premiumContext.ts';
import { judgeCard, premiumHosts } from '#core/services/discoverQuality.ts';
import { PREMIUM_SITES } from '../../packages/core/src/recreate/premiumSites.ts';

const ids = new Set(PREMIUM_TYPES.map((t) => t.id));

test('the type list is short, unique and plain', () => {
  assert.equal(ids.size, PREMIUM_TYPES.length);
  assert.ok(PREMIUM_TYPES.length >= 10 && PREMIUM_TYPES.length <= 25);
  for (const t of PREMIUM_TYPES) {
    assert.match(t.id, /^[a-z][a-z-]*$/);
    assert.ok(t.name && t.what.length > 15 && t.synonyms.length > 0, t.id);
  }
});

test('every premium piece has 1-3 valid types, main first, and every type id used is in the list', () => {
  for (const d of PREMIUM_DEMOS) {
    const types = premiumTypesOf(d.key);
    assert.ok(types.length >= 1 && types.length <= 3, `${d.key} has ${types.length} types`);
    assert.equal(new Set(types).size, types.length, `${d.key} repeats a type`);
    for (const t of types) assert.ok(ids.has(t), `${d.key}: unknown type ${t}`);
  }
  const keys = new Set(PREMIUM_DEMOS.map((d) => d.key));
  for (const [key, types] of Object.entries(PREMIUM_TYPE_OF)) {
    assert.ok(keys.has(key), `types for a piece that does not exist: ${key}`);
    for (const t of types) assert.ok(ids.has(t), `${key}: unknown type ${t}`);
  }
  // Every type in the list is used by at least one piece, so no chip shows 0.
  for (const t of premiumTypeIndex()) assert.ok(t.count > 0, `${t.id} is unused`);
});

test('type words in a query are found by id, name, synonym or phrase', () => {
  assert.deepEqual(premiumTypesInQuery('cards'), ['card']);
  assert.ok(premiumTypesInQuery('a before and after slider').includes('toggle'));
  assert.ok(premiumTypesInQuery('a before and after slider').includes('slider-carousel'));
  assert.ok(premiumTypesInQuery('Pricing table').includes('pricing'));
  assert.deepEqual(premiumTypesInQuery('zzzz'), []);
});

test('search answers say how many match in all, how many are shown, and how to get the rest', () => {
  const r = searchPremium('card');
  const all = searchPremium('card', { limit: 1000 });
  // total counts only real fits; with a limit bigger than total, weak matches may follow, marked weak: true.
  const fits = all.filter((x) => !x.weak);
  assert.equal(r.total, fits.length);
  assert.equal(all.total, fits.length);
  assert.equal(all.weak_shown, all.length - fits.length);
  assert.ok(all.slice(0, fits.length).every((x) => !x.weak), 'real fits come before weak matches');
  assert.ok(r.shown <= 5 && r.shown === r.length);
  assert.ok(r.total >= premiumTypeIndex().find((t) => t.id === 'card')!.count, 'every piece typed card matches "card"');
  assert.equal(r.offset, 0);
  assert.equal(r.next_offset, 5);
  assert.match(r.more, /offset=5/);
  assert.ok(r.every((x) => x.types.includes('card')), 'the first page for "card" is all card-typed pieces');
  const next = searchPremium('card', { offset: 5, limit: 5 });
  assert.equal(next.total, r.total);
  assert.deepEqual(next.map((x) => x.key), fits.slice(5, 10).map((x) => x.key));
  const last = searchPremium('card', { offset: r.total - 1, limit: 5 });
  assert.equal(last.shown, 1);
  assert.equal(last.next_offset, null);
  const none = searchPremium('zzzz qqqq');
  assert.equal(none.total, 0);
  assert.match(none.more, /catalogue/);
});

test('"card design for a product list" ranks a card or product-showcase piece first', () => {
  const r = searchPremium('card design for a product list');
  assert.ok(r.types_asked.includes('card'));
  assert.ok(['card', 'product-showcase'].some((t) => r[0]!.types.includes(t)), `${r[0]!.key}: ${r[0]!.types.join(',')}`);
});

test('the type filter keeps only pieces of that type, by id or name', () => {
  const cards = searchPremium('', { type: 'card', limit: 100 });
  assert.equal(cards.total, premiumTypeIndex().find((t) => t.id === 'card')!.count);
  assert.ok(cards.every((x) => x.types.includes('card')));
  assert.equal(searchPremium('', { type: 'Cards', limit: 100 }).total, cards.total);
  assert.ok(searchPremium('scroll', { type: 'list', limit: 100 }).every((x) => x.types.includes('list')));
});

test('the catalogue lists every piece once, and its counts add up', () => {
  const c = premiumCatalogueJson({ origin: 'https://lib.test' });
  assert.equal(c.total, PREMIUM_DEMOS.length);
  assert.deepEqual(c.pieces.map((p) => p.key), PREMIUM_DEMOS.map((d) => d.key));
  const typeUses = PREMIUM_DEMOS.reduce((n, d) => n + premiumTypesOf(d.key).length, 0);
  assert.equal(c.by_type.reduce((n, t) => n + t.count, 0), typeUses);
  assert.equal(c.by_type.reduce((n, t) => n + t.main, 0), PREMIUM_DEMOS.filter((d) => premiumTypesOf(d.key).length).length);
  const patternUses = PREMIUM_DEMOS.reduce((n, d) => n + PREMIUM_GUIDE[d.key]!.patterns.length, 0);
  assert.equal(c.by_pattern.reduce((n, p) => n + p.count, 0), patternUses);
  const sectionUses = PREMIUM_DEMOS.reduce((n, d) => n + PREMIUM_GUIDE[d.key]!.sections.length, 0);
  assert.equal(c.by_section_raw.reduce((n, s) => n + s.count, 0), sectionUses);
  // Canonical sections: each piece counts once per canonical section it has.
  const canonicalUses = PREMIUM_DEMOS.reduce((n, d) => n + premiumSectionsOf(d.key).length, 0);
  assert.equal(c.by_section.reduce((n, s) => n + s.count, 0), canonicalUses);
  assert.equal(c.by_section.reduce((n, s) => n + s.main, 0), PREMIUM_DEMOS.length);
  for (const p of c.pieces) {
    assert.ok(p.when.length > 10 && p.when.length <= 125, `${p.key}: when is ${p.when.length} long`);
    assert.equal(p.context_url, `https://lib.test/api/v1/premium/${p.key}/context`);
  }
  const md = premiumCatalogueMarkdown({ origin: 'https://lib.test' });
  for (const d of PREMIUM_DEMOS) assert.ok(md.includes(`\`${d.key}\``), d.key);
  for (const want of ['# Premium catalogue', '## By type', '## By section', '## By pattern', '## Every piece', '## How to choose', '`card` Cards:']) assert.ok(md.includes(want), want);
});

test('the Copy for AI bundle names the piece\'s types', () => {
  const md = premiumContext('record-wall')!;
  assert.match(md, /Types \(what kind of UI, main first\): Cards \(`card`\), Galleries \(`gallery`\)/);
});

test('a Discover card whose site is already in Premium is hidden as in_premium, naming the piece', () => {
  const live = { image: 'https://cdn.example/og.png', checked_at: '2026-12-18T00:00:00Z' };
  const v = judgeCard({ url: 'https://www.cosmos.so/', tags: ['3d'], preview: live });
  assert.equal(v.verdict, 'hide');
  assert.equal(v.reason, 'in_premium');
  assert.match(v.why, /Search cloud/);
  // Every credited site and every top site is covered, each with a visible credit link in Premium.
  const hosts = premiumHosts();
  for (const d of PREMIUM_DEMOS) {
    const url = premiumCredit(d).site?.url;
    if (!url) continue;
    const h = new URL(url).hostname.replace(/^www\./, '');
    assert.ok(hosts[h]?.some((x) => x.includes(`(${d.key})`)), `${d.key}: ${h} not covered`);
  }
  for (const st of PREMIUM_SITES) assert.ok(hosts[new URL(st.url).hostname.replace(/^www\./, '')], st.name);
  // A social, video or code host is never a site match, even if a credit pointed at it.
  const fake = { 'instagram.com': ['should never be used'] };
  assert.equal(judgeCard({ url: 'https://www.instagram.com/reel/abc/', tags: [], preview: live }).reason, null);
  for (const h of ['instagram.com', 'youtube.com', 'vimeo.com', 'github.com', 'codepen.io', 'dribbble.com', 'behance.net', 'x.com']) assert.ok(!hosts[h], h);
  assert.equal(judgeCard({ url: 'https://unrelated-shop.example/', tags: [], preview: live }, {}, fake).verdict, 'keep');
});
