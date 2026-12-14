import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseColour, toHex, contrastRatio, deltaE, isNeutral, hsl } from '#core/analysis/colour.ts';

test('parseColour reads hex, rgb, hsl and names', () => {
  assert.equal(toHex(parseColour('#fff')!), '#ffffff');
  assert.equal(toHex(parseColour('rgb(255, 0, 0)')!), '#ff0000');
  assert.equal(toHex(parseColour('hsl(120, 100%, 25%)')!), '#008000');
  assert.equal(toHex(parseColour('navy')!), '#000080');
  assert.equal(parseColour('not-a-colour'), null);
});

test('contrastRatio matches WCAG values', () => {
  assert.equal(Math.round(contrastRatio(parseColour('#000')!, parseColour('#fff')!)), 21);
  assert.ok(contrastRatio(parseColour('#777')!, parseColour('#fff')!) < 4.5);
});

test('deltaE, isNeutral and hsl', () => {
  assert.equal(deltaE(parseColour('#123456')!, parseColour('#123456')!), 0);
  assert.ok(deltaE(parseColour('#000')!, parseColour('#fff')!) > 90);
  assert.equal(isNeutral(parseColour('#f4f4f2')!), true);
  assert.equal(isNeutral(parseColour('#e63946')!), false);
  assert.equal(Math.round(hsl(parseColour('#ff0000')!).h), 0);
});
