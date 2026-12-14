import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCss, mediaMatches, specificity, compareSpec, expandShorthand, resolveVars, toPx, splitTopLevel, isColour } from '#core/capture/css.ts';

test('mediaMatches handles min, max, range syntax and em units', () => {
  assert.equal(mediaMatches('(max-width: 900px)', 390), true);
  assert.equal(mediaMatches('(max-width: 900px)', 1440), false);
  assert.equal(mediaMatches('(min-width: 40em)', 640), true);
  assert.equal(mediaMatches('(min-width: 40em)', 639), false);
  assert.equal(mediaMatches('(width >= 768px)', 834), true);
  assert.equal(mediaMatches('print', 1440), false);
  assert.equal(mediaMatches(null, 1440), true);
});

test('specificity orders ids over classes over tags', () => {
  assert.deepEqual(specificity('#a .b p'), [1, 1, 1]);
  assert.ok(compareSpec(specificity('.a.b'), specificity('.a p')) > 0);
  assert.ok(compareSpec(specificity('#x'), specificity('.a.b.c')) > 0);
});

test('parseCss flattens media rules and collects custom properties', () => {
  const p = parseCss(':root{--ink:#111}h1{color:var(--ink)}@media (max-width:600px){h1{font-size:2rem}}@font-face{font-family:X;src:url(x.woff2)}');
  assert.ok(p.rules.some((r) => r.media === '(max-width:600px)'));
  assert.equal(p.fontFaces.length, 1);
});

test('expandShorthand splits padding and gap', () => {
  const pad = Object.fromEntries(expandShorthand('padding', '4px 8px'));
  assert.deepEqual([pad['padding-top'], pad['padding-right'], pad['padding-bottom'], pad['padding-left']], ['4px', '8px', '4px', '8px']);
  const gap = Object.fromEntries(expandShorthand('gap', '12px 24px'));
  assert.deepEqual([gap['row-gap'], gap['column-gap']], ['12px', '24px']);
});

test('resolveVars follows nested variables and fallbacks', () => {
  assert.equal(resolveVars('var(--a)', { '--a': 'var(--b)', '--b': '#fff' }), '#fff');
  assert.equal(resolveVars('var(--missing, 3px)', {}), '3px');
});

test('toPx, splitTopLevel and isColour', () => {
  assert.equal(toPx('2rem'), 32);
  assert.equal(toPx('12px'), 12);
  assert.deepEqual(splitTopLevel('1px solid rgb(0, 0, 0)'), ['1px', 'solid', 'rgb(0, 0, 0)']);
  assert.equal(isColour('#abc'), true);
  assert.equal(isColour('solid'), false);
});
