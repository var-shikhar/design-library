import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { StaticInspector } from '#core/capture/static.ts';
import { segmentPage } from '#core/analysis/segment.ts';
import { extractTokens, compareTokens, tokensToCss } from '#core/analysis/tokens.ts';
import { startFixtureServer, fixturePolicy, VIEWPORTS, findNode, type FixtureServer } from '../helpers/fixtures.ts';

let srv: FixtureServer;
before(async () => { srv = await startFixtureServer(); });
after(async () => { await srv.close(); });
const insp = () => new StaticInspector({ policy: fixturePolicy });

test('static inspector resolves the cascade per viewport', async () => {
  const r = await insp().inspect({ url: `${srv.url}/halden-rowe/`, viewports: VIEWPORTS });
  assert.equal(r.engine, 'static');
  assert.ok(r.title.length > 0);
  const h1 = findNode(r.root, (n) => n.tag === 'h1');
  assert.equal(h1.styles['font-size'], '72px');
  assert.equal(h1.responsive.mobile['font-size'], '44px');
  assert.match(h1.styles['font-family'], /Canela/);
  assert.ok(r.interactions.length > 0);
  assert.ok(r.interactions.every((i) => i.method === 'css-declared' || i.method === 'dom-semantics'), 'static engine never claims browser-verified evidence');
  assert.ok(r.limitations.length >= 1);
  assert.doesNotMatch(r.html, /<script/i);
});

test('segmentation finds the expected sections on each fixture', async () => {
  const expect: Record<string, string[]> = {
    'halden-rowe': ['header', 'hero', 'testimonials', 'forms', 'footer'],
    'ashcombe-chambers': ['header', 'hero', 'accordions', 'footer'],
    ledgerline: ['header', 'hero', 'pricing', 'authentication', 'footer'],
  };
  for (const [site, cats] of Object.entries(expect)) {
    const r = await insp().inspect({ url: `${srv.url}/${site}/`, viewports: VIEWPORTS });
    const segs = segmentPage(r.root, r.interactions);
    const found = segs.map((s) => s.category);
    for (const c of cats) assert.ok(found.includes(c), `${site}: missing ${c} in ${found.join(',')}`);
    for (const s of segs) { assert.ok(s.confidence > 0 && s.confidence <= 1); assert.ok(s.evidence.length > 0); }
  }
});

test('token extraction and compatibility', async () => {
  const a = await insp().inspect({ url: `${srv.url}/halden-rowe/`, viewports: VIEWPORTS });
  const b = await insp().inspect({ url: `${srv.url}/ledgerline/`, viewports: VIEWPORTS });
  const ta = extractTokens(a.root, { mediaQueries: a.mediaQueries, customProperties: a.customProperties });
  const tb = extractTokens(b.root, { mediaQueries: b.mediaQueries, customProperties: b.customProperties });
  assert.ok(ta.colour.length >= 2, 'colours');
  assert.ok(ta.colour.some((c) => c.role === 'background'), 'background role');
  assert.ok(ta.typography.families.length >= 1, 'families');
  assert.ok(ta.breakpoints.length >= 1, 'breakpoints');
  const self = compareTokens(ta, ta);
  assert.equal(self.score, 100);
  const cross = compareTokens(ta, tb);
  assert.ok(cross.score < 100 && cross.checks.some((c) => !c.passed));
  assert.match(tokensToCss(ta), /^:root \{/);
});
