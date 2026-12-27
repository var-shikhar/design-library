import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PREMIUM_DEMOS, searchPremium } from '../../packages/core/src/recreate/premiumDemos.ts';
import { PREMIUM_MOTION, PREMIUM_MOTION_LEVELS, PREMIUM_MOTION_PICKS, premiumMotionIndex, premiumMotionLeaning, premiumMotionOf } from '../../packages/core/src/recreate/premiumMotion.ts';
import { loadPremiumSamples, parseSample, usePremiumSamplesDir, premiumSamples, findPremiumSamples, sampleDetail } from '../../packages/core/src/recreate/premiumSamples.ts';
import { premiumCatalogueJson, premiumCatalogueMarkdown } from '../../packages/core/src/recreate/premiumCatalogue.ts';
import { premiumContext } from '../../packages/core/src/recreate/premiumContext.ts';
import { PREMIUM_AS_SECTION } from '../../packages/core/src/recreate/premiumSection.ts';
import { agentGuideMarkdown } from '../../packages/core/src/recreate/premiumAgentGuide.ts';

const FIXTURE = fileURLToPath(new URL('../fixtures/samples/', import.meta.url));
const EMPTY = fileURLToPath(new URL('../fixtures/no-samples-here/', import.meta.url));

test('every premium piece has a motion level, and every level has pieces and a description', () => {
  const keys = new Set(PREMIUM_DEMOS.map((d) => d.key));
  for (const d of PREMIUM_DEMOS) assert.ok(['calm', 'moderate', 'bold'].includes(PREMIUM_MOTION[d.key]!), `${d.key} has no motion level`);
  for (const k of Object.keys(PREMIUM_MOTION)) assert.ok(keys.has(k), `motion level for a piece that does not exist: ${k}`);
  const idx = premiumMotionIndex();
  assert.equal(idx.reduce((n, m) => n + m.count, 0), PREMIUM_DEMOS.length);
  for (const m of idx) assert.ok(m.count > 0 && m.what.length > 20 && m.suits.length >= 3, m.id);
  assert.ok(PREMIUM_MOTION_LEVELS.find((m) => m.id === 'calm')!.suits.some((s) => /law/.test(s)));
  assert.ok(PREMIUM_MOTION_LEVELS.find((m) => m.id === 'bold')!.suits.some((s) => /pub|nightlife/.test(s)));
  for (const side of ['calm', 'bold'] as const) for (const k of PREMIUM_MOTION_PICKS[side]) assert.equal(premiumMotionOf(k), side, `${k} is picked for ${side}`);
});

test('the motion filter keeps only that level and combines with other filters', () => {
  const calm = searchPremium('', { motion: 'calm', limit: 200 });
  assert.equal(calm.total, premiumMotionIndex().find((m) => m.id === 'calm')!.count);
  assert.ok(calm.every((d) => d.motion === 'calm'));
  const boldCards = searchPremium('', { motion: 'bold', type: 'card', limit: 200 });
  assert.ok(boldCards.every((d) => d.motion === 'bold' && d.types.includes('card')));
  assert.ok(searchPremium('pricing', { limit: 5 }).every((d) => typeof d.motion === 'string'));
});

test('a query naming a calm business ranks calm pieces first; a bold one ranks bold first', () => {
  assert.equal(premiumMotionLeaning('website for a law firm'), 'calm');
  assert.equal(premiumMotionLeaning('dental clinic homepage'), 'calm');
  assert.equal(premiumMotionLeaning('pub night website'), 'bold');
  assert.equal(premiumMotionLeaning('scroll effect for a project list'), null);
  const law = searchPremium('website for a law firm', { limit: 10 });
  assert.equal(law.motion_asked, 'calm');
  // total counts only pieces made for law (or used by the law sample); calm near misses fill the page, marked weak.
  assert.ok(law.total >= 5 && law.length >= 8, 'a business-only query still answers');
  assert.ok(law.slice(0, 5).every((d) => d.motion === 'calm'), law.map((d) => `${d.key}:${d.motion}`).join(' '));
  assert.ok(!law.some((d) => d.motion === 'bold'));
  const pub = searchPremium('pub night website', { limit: 10 });
  assert.equal(pub.motion_asked, 'bold');
  assert.ok(pub.slice(0, 5).every((d) => d.motion === 'bold'), pub.map((d) => `${d.key}:${d.motion}`).join(' '));
  // Calm then moderate: once the calm pieces run out, moderate comes before any bold.
  const all = searchPremium('website for a law firm', { limit: 200 });
  const order = all.map((d) => d.motion);
  assert.ok(order.lastIndexOf('calm') < order.indexOf('moderate'));
  // Content words still decide within the level: testimonials for a law firm puts the proof wall first.
  assert.equal(searchPremium('law firm testimonials', { limit: 3 })[0]!.key, 'proof-wall');
});

test('the sample loader reads and checks the fixture, and ignores folders without sample.json', () => {
  const load = loadPremiumSamples(FIXTURE);
  assert.deepEqual(load.errors, []);
  assert.equal(load.samples.length, 1);
  const s = load.samples[0]!;
  assert.equal(s.id, 'law-office');
  assert.equal(s.motion_level, 'calm');
  assert.equal(s.url, '/samples/law-office/');
  assert.equal(s.thumb, null);
  // pieces_used gains the piece a section uses but the list left out.
  assert.deepEqual(s.pieces_used, ['proof-wall', 'front-page']);
  const d = sampleDetail(s, 'http://lib.test');
  assert.equal(d.pieces.length, 2);
  assert.equal(d.sections[1]!.piece_detail!.context_url, 'http://lib.test/api/v1/premium/proof-wall/context');
  assert.equal(d.sections[0]!.piece_detail, null);
  assert.deepEqual(loadPremiumSamples(EMPTY), { samples: [], errors: [], dir: EMPTY });
});

test('the sample loader rejects an unknown piece key, an unknown pattern and an id that does not match its folder', async () => {
  const raw = JSON.parse(await readFile(path.join(FIXTURE, 'law-office', 'sample.json'), 'utf8'));
  assert.throws(() => parseSample({ ...raw, pieces_used: ['no-such-piece'] }, 'law-office'), /no-such-piece" is not a Premium piece/);
  assert.throws(() => parseSample({ ...raw, sections: [{ ...raw.sections[1], piece: 'nope' }] }, 'law-office'), /sections\.0\.piece "nope"/);
  assert.throws(() => parseSample({ ...raw, sections: [{ ...raw.sections[1], patterns: ['made-up'] }] }, 'law-office'), /not a Premium pattern/);
  assert.throws(() => parseSample(raw, 'other-folder'), /must match its folder/);
  assert.throws(() => parseSample({ ...raw, motion_level: 'loud' }, 'law-office'), /motion_level/);
  // In a folder, a bad sample is left out and named, and the good ones still load.
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-samples-'));
  for (const [id, body] of [['good', { ...raw, id: 'good' }], ['bad', { ...raw, id: 'bad', pieces_used: ['ghost-piece'] }]] as const) {
    await mkdir(path.join(dir, id));
    await writeFile(path.join(dir, id, 'sample.json'), JSON.stringify(body));
    await writeFile(path.join(dir, id, 'index.html'), '<!doctype html><p>x</p>');
  }
  const load = loadPremiumSamples(dir);
  assert.deepEqual(load.samples.map((s) => s.id), ['good']);
  assert.equal(load.errors.length, 1);
  assert.match(load.errors[0]!, /ghost-piece/);
});

test('the catalogue has motion counts, motion per piece, the section guide, and the samples section only when samples exist', () => {
  usePremiumSamplesDir(EMPTY);
  const none = premiumCatalogueJson();
  assert.equal(none.samples.length, 0);
  assert.deepEqual(none.by_motion.map((m) => m.id), ['calm', 'moderate', 'bold']);
  assert.equal(none.by_motion.reduce((n, m) => n + m.count, 0), PREMIUM_DEMOS.length);
  assert.ok(none.pieces.every((p) => ['calm', 'moderate', 'bold'].includes(p.motion)));
  const mdNone = premiumCatalogueMarkdown();
  assert.ok(mdNone.includes('## By motion level'));
  assert.ok(mdNone.includes('Choose the motion level for the business'));
  assert.ok(mdNone.includes('## Using a piece as a section'));
  assert.ok(!mdNone.includes('## Sample sites by industry'));

  usePremiumSamplesDir(FIXTURE);
  assert.equal(premiumSamples().length, 1);
  const md = premiumCatalogueMarkdown({ origin: 'http://lib.test' });
  assert.ok(md.includes('## Sample sites by industry (1)'));
  assert.ok(md.includes('Law firm · calm · Understand what the firm handles'));
  assert.ok(md.includes('http://lib.test/samples/law-office/'));
  assert.equal(findPremiumSamples('law')[0]!.id, 'law-office');
  assert.deepEqual(findPremiumSamples('pub'), []);
  assert.ok(agentGuideMarkdown('http://lib.test').includes('Law firm (calm)'));
  usePremiumSamplesDir(EMPTY);
});

test('every Copy for AI bundle links the section guide (not repeated) near the top and names the motion level', async () => {
  assert.ok(PREMIUM_AS_SECTION.length >= 8 && PREMIUM_AS_SECTION.length <= 13);
  assert.ok(PREMIUM_AS_SECTION.some((l) => l.includes('DEMO.vscroll')) && PREMIUM_AS_SECTION.some((l) => /footer/.test(l)));
  const md = premiumContext('proof-wall')!;
  assert.ok(!md.includes('## Using a piece as a section of a page'), 'the shared guide is linked, not repeated');
  const guideAt = md.indexOf('/api/v1/premium/section-guide');
  assert.ok(guideAt > 0 && guideAt < md.indexOf('## The piece') && guideAt < md.indexOf('## When to use'));
  const { premiumSectionGuideMarkdown } = await import('../../packages/core/src/recreate/premiumSection.ts');
  const guide = premiumSectionGuideMarkdown('https://lib.test');
  assert.ok(PREMIUM_AS_SECTION.every((l) => guide.includes(l)) && guide.includes('https://lib.test/demos/base.js'));
  assert.ok(md.includes('- Motion level: calm'));
});

test('a multi-page sample lists its pages (home first, files present) and can name its field and variant', async () => {
  const raw = JSON.parse(await readFile(path.join(FIXTURE, 'law-office', 'sample.json'), 'utf8'));
  const pages = [{ file: 'index.html', title: 'Home', purpose: 'What the firm does.' }, { file: 'fees.html', title: 'Fees', purpose: 'Every fee.' }];
  const ok = parseSample({ ...raw, field: 'law', variant: 'calm multi-page', choose_when: 'A small firm with fixed fees.', pages }, 'law-office', { hasFile: () => true });
  assert.equal(ok.field, 'law');
  assert.equal(ok.pages!.length, 2);
  assert.throws(() => parseSample({ ...raw, pages }, 'law-office', { hasFile: (f) => f === 'index.html' }), /fees\.html" is missing/);
  assert.throws(() => parseSample({ ...raw, pages: [pages[1]] }, 'law-office', { hasFile: () => true }), /start with index\.html/);
  assert.throws(() => parseSample({ ...raw, pages: [{ ...pages[0], file: '../x.html' }] }, 'law-office'), /plain name/);
  assert.throws(() => parseSample({ ...raw, field: 'Law Firms' }, 'law-office'), /field/);
  const { sampleSummary } = await import('#core/recreate/premiumSamples.ts');
  const sum = sampleSummary(ok, 'https://x.test');
  assert.equal(sum.pages[1]!.url, 'https://x.test/samples/law-office/fees.html');
  assert.equal(sum.variant, 'calm multi-page');
});
