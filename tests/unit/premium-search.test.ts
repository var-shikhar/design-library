import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PREMIUM_DEMOS, searchPremium } from '../../packages/core/src/recreate/premiumDemos.ts';
import { PREMIUM_SECTIONS, findPremiumSection, premiumSectionIndex, premiumSectionsInQuery, premiumSectionsOf, unmappedSectionNames } from '../../packages/core/src/recreate/premiumSections.ts';
import { premiumMotionOf } from '../../packages/core/src/recreate/premiumMotion.ts';
import { premiumCatalogueJson, premiumCatalogueMarkdown } from '../../packages/core/src/recreate/premiumCatalogue.ts';
import { agentGuideMarkdown } from '../../packages/core/src/recreate/premiumAgentGuide.ts';

const show = (r: ReturnType<typeof searchPremium>) => `${r.total}: ${r.map((d) => `${d.key}:${d.motion}${d.weak ? '(weak)' : ''}`).join(' ')}`;

test('every free-text section maps onto a short list of canonical sections, and every piece has one', () => {
  assert.deepEqual(unmappedSectionNames(), [], 'map these names in premiumSections.ts');
  const ids = new Set(PREMIUM_SECTIONS.map((s) => s.id));
  assert.equal(ids.size, PREMIUM_SECTIONS.length);
  assert.ok(PREMIUM_SECTIONS.length >= 15 && PREMIUM_SECTIONS.length <= 32);
  for (const s of PREMIUM_SECTIONS) for (const n of s.near) assert.ok(n.startsWith('type:') || ids.has(n), `${s.id} near ${n}`);
  for (const d of PREMIUM_DEMOS) assert.ok(premiumSectionsOf(d.key).length >= 1, d.key);
  const idx = premiumSectionIndex();
  assert.equal(idx.find((s) => s.id === 'team')!.count, PREMIUM_DEMOS.filter((d) => premiumSectionsOf(d.key).includes('team')).length);
  assert.ok(idx.find((s) => s.id === 'hero')!.count > 20);
});

test('section synonyms find the canonical section, phrases first, single words exactly', () => {
  assert.equal(findPremiumSection('timetable')?.id, 'schedule');
  assert.equal(findPremiumSection('Programme')?.id, 'schedule');
  assert.equal(findPremiumSection('process')?.id, 'how-it-works');
  assert.equal(findPremiumSection('steps')?.id, 'how-it-works');
  assert.equal(findPremiumSection('staff')?.id, 'team');
  assert.equal(findPremiumSection('visit us')?.id, 'contact');
  assert.equal(findPremiumSection('project-list')?.id, 'project-list');
  assert.deepEqual(premiumSectionsInQuery('a timetable for the weekend').map((s) => s.id), ['schedule']);
  assert.deepEqual(premiumSectionsInQuery('team of doctors').map((s) => s.id), ['team']);
  assert.deepEqual(premiumSectionsInQuery('get in touch').map((s) => s.id), ['contact']);
  assert.deepEqual(premiumSectionsInQuery('website for a doctor'), [], '"doctor" alone names a business, not a team');
  // section= takes a canonical id or a synonym.
  const process = searchPremium('', { section: 'process', limit: 50 });
  assert.ok(process.total > 0 && process.every((d) => d.section_ids.includes('how-it-works')), show(process));
  assert.equal(searchPremium('', { section: 'how-it-works', limit: 50 }).total, process.total);
  const staff = searchPremium('', { section: 'staff', limit: 50 });
  assert.ok(staff.total >= 3 && staff.every((d) => d.section_ids.includes('team')));
});

test('"timetable" asks for the schedule section; none exists yet, so total is 0 with a suggestion', () => {
  const r = searchPremium('timetable');
  assert.deepEqual(r.sections_asked, ['schedule']);
  assert.equal(premiumSectionIndex().find((s) => s.id === 'schedule')!.count, 0);
  assert.equal(r.total, 0, show(r));
  assert.ok(r.every((d) => d.weak), 'anything shown is a weak match');
  assert.ok(r.suggest && r.suggest.sections.some((s) => s.id === 'event'), JSON.stringify(r.suggest));
  assert.match(r.more, /No piece has a schedule section yet/);
});

test('"music festival" counts only event-fit pieces, all bold or moderate (was 83 of 98)', () => {
  const r = searchPremium('music festival', { limit: 100 });
  const fits = r.filter((d) => !d.weak);
  assert.equal(r.motion_asked, 'bold');
  assert.ok(r.total >= 5 && r.total <= 25, show(r));
  assert.ok(fits.every((d) => d.motion !== 'calm'), show(r));
  assert.ok(fits.every((d) => d.why.some((w) => /business|sample/.test(w))), 'every fit names the business or comes from its sample');
  assert.ok(searchPremium('music festival').slice(0, 5).every((d) => d.motion === 'bold'));
});

test('"website for a family dental clinic" answers with calm pieces first, more than four of them', () => {
  const r = searchPremium('website for a family dental clinic', { limit: 10 });
  assert.equal(r.motion_asked, 'calm');
  assert.ok(r.total > 4 || r.suggest, show(r));
  assert.ok(r.slice(0, 5).every((d) => d.motion === 'calm'), show(r));
  assert.ok(!r.some((d) => d.motion === 'bold'));
  // A calm piece that names health in its use comes first.
  assert.ok(r[0]!.why.some((w) => /^fits the business \(health\)/.test(w)), show(r));
});

test('"team of doctors" ranks a team-section piece first, and says when no calm one exists', () => {
  const r = searchPremium('team of doctors');
  assert.ok(r[0]!.section_ids.includes('team'), show(r));
  assert.ok(r.filter((d) => !d.weak).every((d) => d.section_ids.includes('team') || d.why.some((w) => /team/.test(w))));
  assert.notEqual(r[0]!.key, 'price-ladder');
  const calmTeam = PREMIUM_DEMOS.some((d) => premiumMotionOf(d.key) === 'calm' && premiumSectionsOf(d.key).includes('team'));
  if (!calmTeam) {
    assert.ok(r.suggest, 'no calm team piece: the answer says so');
    assert.equal(r.suggest!.motion, 'calm');
    assert.match(r.suggest!.text, /No calm piece fits/);
  }
});

test('"card design for a product list" counts far fewer pieces, card and product pieces first (was 67)', () => {
  const r = searchPremium('card design for a product list');
  assert.ok(r.types_asked.includes('card'));
  assert.ok(r.total <= 25, show(r));
  for (const d of r.slice(0, 3)) assert.ok(['card', 'product-showcase'].some((t) => d.types.includes(t)), show(r));
});

test('business words are context: they rank and choose the motion level, but add no matches of their own', () => {
  assert.equal(searchPremium('testimonials for a pub').total, searchPremium('testimonials').total);
  assert.equal(searchPremium('law firm pricing').total, searchPremium('pricing').total);
  assert.equal(searchPremium('law firm testimonials')[0]!.key, 'proof-wall');
  assert.equal(searchPremium('pricing')[0]!.key, 'price-ladder');
  assert.equal(searchPremium('pricing for a team tool')[0]!.key, 'price-ladder');
});

test('a nonsense query returns total 0, nothing shown, and a suggestion', () => {
  const r = searchPremium('zzzz qqqq');
  assert.equal(r.total, 0);
  assert.equal(r.length, 0);
  assert.deepEqual(r.unmatched_words, ['zzzz', 'qqqq']);
  assert.ok(r.suggest && r.suggest.text.length > 20 && r.suggest.types.length > 0, JSON.stringify(r.suggest));
  assert.match(r.more, /catalogue/);
  // A word that misses is left out when the rest of the query still fits.
  const mixed = searchPremium('zzzz testimonials');
  assert.equal(mixed.total, searchPremium('testimonials').total);
  assert.deepEqual(mixed.unmatched_words, ['zzzz']);
  // A misspelling suggests the type it is close to.
  assert.ok(searchPremium('pricng').suggest!.types.some((t) => t.id === 'pricing'));
});

test('weak matches only fill the first page when every real fit is on it, and are never counted', () => {
  const r = searchPremium('testimonials', { limit: 10 });
  assert.equal(r.shown, r.length);
  assert.equal(r.weak_shown, r.filter((d) => d.weak).length);
  assert.equal(r.total, r.length - r.weak_shown);
  const page2 = searchPremium('card', { offset: 5, limit: 5 });
  assert.ok(page2.every((d) => !d.weak));
  // Filters alone: every piece the filters keep is a fit.
  const calm = searchPremium('', { motion: 'calm', limit: 200 });
  assert.ok(calm.every((d) => !d.weak) && calm.suggest === null);
  // A filter that leaves too few says how many fit without it.
  const tight = searchPremium('testimonials', { motion: 'bold' });
  assert.equal(tight.total, 0);
  assert.match(tight.more, /without motion=bold/);
});

test('the catalogue and the agent guide list the canonical sections and explain total, weak and suggest', () => {
  const c = premiumCatalogueJson();
  assert.equal(c.by_section.length, PREMIUM_SECTIONS.length);
  assert.ok(c.by_section.every((s) => typeof s.id === 'string' && typeof s.count === 'number'));
  assert.equal(c.by_section.find((s) => s.id === 'schedule')!.count, 0);
  assert.ok(c.by_section_raw.length > 50);
  const md = premiumCatalogueMarkdown();
  for (const want of ['## By section', '`how-it-works`', 'weak: true', 'suggest']) assert.ok(md.includes(want), want);
  const guide = agentGuideMarkdown('http://lib.test');
  for (const want of ['weak', 'suggest', '/api/v1/premium/sections', 'only pieces that really fit']) assert.ok(guide.includes(want), want);
});
