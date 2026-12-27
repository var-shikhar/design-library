import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PREMIUM_DEMOS, PREMIUM_GUIDE, premiumCredit, premiumDemoUrl, searchPremium } from '../../packages/core/src/recreate/premiumDemos.ts';

const DEMOS = join(import.meta.dirname, '..', '..', 'apps', 'web', 'public', 'demos');

test('every premium demo has its page and script, with unique keys', () => {
  const keys = new Set<string>();
  for (const d of PREMIUM_DEMOS) {
    assert.ok(!keys.has(d.key), `duplicate key ${d.key}`);
    keys.add(d.key);
    assert.equal(premiumDemoUrl(d.key), `/demos/${d.key}.html`);
    const html = join(DEMOS, `${d.key}.html`);
    assert.ok(existsSync(html), `missing page for ${d.key}`);
    assert.ok(existsSync(join(DEMOS, 'js', `${d.key}.js`)), `missing script for ${d.key}`);
    assert.ok(d.summary.length > 20 && d.built_with.length > 0, `thin entry for ${d.key}`);
  }
});

test('premium demo pages load scripts only from this site and run no inline script', () => {
  for (const d of PREMIUM_DEMOS) {
    const html = readFileSync(join(DEMOS, `${d.key}.html`), 'utf8');
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
    assert.ok(scripts.length > 0, `${d.key} has no scripts`);
    for (const [, attrs, body] of scripts) {
      assert.match(attrs, /src="(?!https?:|\/\/)[^"]+"/, `${d.key} loads a script from elsewhere or inline`);
      assert.equal(body.trim(), '', `${d.key} has an inline script`);
    }
  }
});

test('the looks in the API match the looks the demo pages know', async () => {
  const { PREMIUM_LOOKS, premiumLookUrl } = await import('../../packages/core/src/recreate/premiumDemos.ts');
  const base = readFileSync(join(DEMOS, 'base.js'), 'utf8');
  const ids = [...base.matchAll(/\{ id: '([a-z]+)', name: '([A-Za-z]+)'/g)].map((m) => m[1]);
  assert.deepEqual(ids, PREMIUM_LOOKS.map((l) => l.id));
  PREMIUM_LOOKS.forEach((l, i) => assert.equal(l.v, i + 1));
  assert.equal(premiumLookUrl('record-wall', 3), '/demos/record-wall.html?v=3');
  assert.equal(premiumLookUrl('record-wall', 0), '/demos/record-wall.html');
});

test('every premium piece has a when-to-use guide, and its page shows the same gesture hint', () => {
  assert.deepEqual(Object.keys(PREMIUM_GUIDE).sort(), PREMIUM_DEMOS.map((d) => d.key).sort());
  for (const d of PREMIUM_DEMOS) {
    const g = PREMIUM_GUIDE[d.key];
    assert.ok(g.trigger.length > 0 && g.sections.length > 0 && g.keywords.length >= 3, d.key);
    assert.ok(g.use_for.length > 30 && g.avoid_when.length > 20, `thin guide for ${d.key}`);
    assert.ok(['light', 'medium', 'heavy'].includes(g.phone_cost), d.key);
    const html = readFileSync(join(DEMOS, `${d.key}.html`), 'utf8');
    const hint = html.match(/<body[^>]*data-hint="([^"]*)"/)?.[1]?.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    assert.equal(hint, d.interaction, `hint on ${d.key}.html is out of step`);
  }
});

test('search by need ranks the fitting piece first', () => {
  assert.equal(searchPremium('client logos')[0].key, 'cylinder-carousel');
  assert.equal(searchPremium('product with colour variants')[0].key, 'product-flip');
  assert.ok(searchPremium('scroll effect for a project list').some((r) => r.key === 'genie-scroll'));
  assert.equal(searchPremium('zzzz qqqq').length, 0);
});

test('no piece plays by itself: no autoplay timers or idle self-demos', () => {
  const base = readFileSync(join(DEMOS, 'base.js'), 'utf8');
  assert.doesNotMatch(base, /opts\.auto|Math\.cos\(t \/ 2100\)/, 'base.js drifts the pointer or auto-scrolls');
  for (const d of PREMIUM_DEMOS) {
    const js = readFileSync(join(DEMOS, 'js', `${d.key}.js`), 'utf8');
    // The word-swap headline rotates its words by design (that is the component); everything else waits for input.
    if (d.key !== 'word-swap-hero') assert.doesNotMatch(js, /setInterval\(/, `${d.key} runs on a timer`);
    assert.doesNotMatch(js, /\bstartAuto\(\)(?!\s*\{)/, `${d.key} starts an autoplay`);
    assert.doesNotMatch(js, /uniform1f\(\s*u\w*,\s*(DEMO\.reduce \? 0 : )?t \/ 1000\)/, `${d.key} drives a shader from wall-clock time`);
  }
});

test('pieces built from a site are self-contained: the site is only an inspired-by note with a date', () => {
  for (const d of PREMIUM_DEMOS.filter((x) => x.inspired)) {
    const i = d.inspired!;
    assert.match(i.url, /^https:\/\//, d.key);
    assert.match(i.seen, /^\d{4}-\d{2}-\d{2}$/, d.key);
    assert.ok(i.what.length > 40, `thin note for ${d.key}`);
    // the credit line may name the source; nothing else on the page may load or link it
    const html = readFileSync(join(DEMOS, `${d.key}.html`), 'utf8').replace(/\sdata-credit-[a-z]+="[^"]*"/g, '');
    const host = new URL(i.url).hostname.replace(/^www\./, '');
    assert.ok(!html.includes(host), `${d.key} page refers to the source site`);
    assert.doesNotMatch(html, /https?:\/\//, `${d.key} page loads or links something outside`);
  }
});

test('every piece says where its idea came from, on its card data and on its own page', () => {
  for (const d of PREMIUM_DEMOS) {
    const c = premiumCredit(d);
    assert.ok(c.note.length > 20, `no credit note for ${d.key}`);
    if (c.site) assert.match(c.site.url, /^https:\/\/[a-z0-9.-]+\//, d.key);
    if (c.reel) assert.match(c.reel.url, /^https:\/\/www\.instagram\.com\/reel\/[A-Za-z0-9_-]+\/$/, d.key);
    const body = readFileSync(join(DEMOS, `${d.key}.html`), 'utf8').match(/<body[^>]*>/)![0];
    const attr = (n: string) => body.match(new RegExp(`data-credit-${n}="([^"]*)"`))?.[1]?.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    if (c.site) { assert.equal(attr('site'), c.site.name, d.key); assert.equal(attr('url'), c.site.url, d.key); }
    if (c.reel) assert.equal(attr('reel'), c.reel.url, d.key);
    assert.ok(attr('site') || attr('reel'), `${d.key} page shows no credit`);
  }
});

test('top sites are linked references with a reason, each pointing at a real piece where one was built', async () => {
  const { PREMIUM_SITES } = await import('../../packages/core/src/recreate/premiumSites.ts');
  assert.ok(PREMIUM_SITES.length > 0);
  const ids = new Set<string>();
  for (const s of PREMIUM_SITES) {
    assert.match(s.url, /^https:\/\//, `${s.name} url`);
    assert.match(s.discover_id, /^REF-\d{4}$/, `${s.name} discover id`);
    assert.ok(!ids.has(s.discover_id), `duplicate ${s.discover_id}`); ids.add(s.discover_id);
    assert.match(s.seen, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(s.why.length > 60, `${s.name} needs a why`);
    if (s.piece) {
      const d = PREMIUM_DEMOS.find((x) => x.key === s.piece);
      assert.ok(d, `${s.name} piece ${s.piece} exists`);
      assert.equal(d!.inspired?.url, s.url, `${s.piece} credits ${s.name}`);
    }
  }
});

test('pieces built from top sites explain why their layout works', () => {
  for (const d of PREMIUM_DEMOS.filter((x) => x.from.startsWith('A top site'))) {
    assert.ok(d.layout_why && d.layout_why.length > 80, `${d.key} needs layout_why`);
    assert.doesNotMatch(d.layout_why!, /\d+\s?%/, `${d.key} layout_why should not quote figures`);
  }
});

test('every piece explains why its layout works, in plain words', () => {
  for (const d of PREMIUM_DEMOS) {
    assert.ok(d.layout_why && d.layout_why.trim().length > 80, `${d.key} needs layout_why`);
    assert.doesNotMatch(d.layout_why!, /\d+\s?%/, `${d.key} layout_why should not quote figures`);
    assert.doesNotMatch(d.layout_why!, /[—–]/, `${d.key} layout_why uses plain punctuation, no dashes`);
  }
});

test('every piece has Premium patterns from the catalogue, and every pattern is used', async () => {
  const { PREMIUM_PATTERNS } = await import('../../packages/core/src/recreate/premiumPatterns.ts');
  const ids = new Set(PREMIUM_PATTERNS.map((p) => p.id));
  assert.equal(ids.size, PREMIUM_PATTERNS.length, 'pattern ids are unique');
  for (const p of PREMIUM_PATTERNS) {
    assert.doesNotMatch(p.name, /^(hero|card|section|footer)$/i, `${p.id} names an idea, not a page part`);
    assert.ok(p.idea.length > 30 && p.why.length > 40, `${p.id} has an idea and a why`);
  }
  const used = new Set<string>();
  for (const d of PREMIUM_DEMOS) {
    const pats = PREMIUM_GUIDE[d.key].patterns;
    assert.ok(pats.length >= 1, `${d.key} has a pattern`);
    for (const id of pats) { assert.ok(ids.has(id), `${d.key}: unknown pattern ${id}`); used.add(id); }
  }
  for (const id of ids) assert.ok(used.has(id), `pattern ${id} is used by a piece`);
});

test('search can filter by pattern, and a piece made for a section ranks first for it', () => {
  const focus = searchPremium('', { pattern: 'one-in-focus', limit: 50 });
  assert.ok(focus.length >= 2);
  assert.ok(focus.every((r) => r.guide.patterns.includes('one-in-focus')));
  assert.equal(searchPremium('testimonials')[0]?.key, 'proof-wall');
});

test('every piece says what happens in 3-5 steps and has 4 still frames on disk', async () => {
  const { PREMIUM_STEPS, premiumFrames, PREMIUM_FRAME_COUNT } = await import('../../packages/core/src/recreate/premiumSteps.ts');
  const keys = new Set(PREMIUM_DEMOS.map((d) => d.key));
  for (const k of Object.keys(PREMIUM_STEPS)) assert.ok(keys.has(k), `steps for unknown piece ${k}`);
  const PUBLIC = join(DEMOS, '..');
  for (const d of PREMIUM_DEMOS) {
    const steps = PREMIUM_STEPS[d.key];
    assert.ok(steps && steps.length >= 3 && steps.length <= 5, `${d.key} needs 3-5 steps`);
    for (const s of steps) assert.ok(s.length > 15 && s.length < 200 && /[.)]$/.test(s), `${d.key}: "${s}"`);
    const frames = premiumFrames(d.key);
    assert.equal(frames.length, PREMIUM_FRAME_COUNT);
    frames.forEach((f, i) => {
      assert.equal(f, `/frames/${d.key}-${i + 1}.jpg`);
      assert.ok(existsSync(join(PUBLIC, f)), `missing frame ${f} (run node scripts/premium-frames.mjs ${d.key})`);
    });
  }
});

test('the Copy for AI bundle has the guide, steps, credit, looks and the piece\'s own code, and only for real keys', async () => {
  const { premiumContext } = await import('../../packages/core/src/recreate/premiumContext.ts');
  for (const d of PREMIUM_DEMOS) {
    const md = premiumContext(d.key, { origin: 'https://lib.test' })!;
    assert.ok(md, d.key);
    assert.ok(md.startsWith(`# ${d.title}`), d.key);
    const js = readFileSync(join(DEMOS, 'js', `${d.key}.js`), 'utf8').trim();
    assert.ok(md.includes(js.slice(0, 200)) && md.includes(js.slice(-120)), `${d.key} bundle has its script`);
    assert.ok(md.includes(`data-hint="`), `${d.key} bundle has its page`);
    const c = premiumCredit(d);
    if (c.site) assert.ok(md.includes(c.site.url), `${d.key} credit site`);
    if (c.reel) assert.ok(md.includes(c.reel.url), `${d.key} credit reel`);
    assert.ok(md.includes(c.note.slice(0, 40)), `${d.key} credit note`);
    assert.ok(md.includes(`Page: https://lib.test/demos/${d.key}.html\n`), `${d.key} page`);
    assert.equal(new Set(md.match(new RegExp(`https://lib\\.test/demos/${d.key}\\.html\\?v=\\d`, 'g')) ?? []).size, 6, `${d.key} lists 6 looks`);
    assert.match(md, /^Credit line \(keep it in the page footer\): Idea: /m, `${d.key} credit line`);
    assert.ok(md.includes('## What happens') && md.includes(`https://lib.test/frames/${d.key}-4.jpg`), `${d.key} steps and frames`);
  }
  for (const bad of ['', 'nope', '../package', 'record-wall/../../x', 'RECORD-WALL']) assert.equal(premiumContext(bad), null, bad);
});
