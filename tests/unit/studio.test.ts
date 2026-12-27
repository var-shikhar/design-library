import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { askFrom, askTo, fits } from '../../apps/web/src/ask.ts';
import { PREMIUM_DEMOS, PREMIUM_GUIDE, premiumCredit } from '#core/recreate/premiumDemos.ts';
import { premiumTypesOf } from '#core/recreate/premiumTypes.ts';
import { premiumMotionOf } from '#core/recreate/premiumMotion.ts';
import { premiumSectionIndex } from '#core/recreate/premiumSections.ts';

const web = new URL('../../apps/web/', import.meta.url);
const items = PREMIUM_DEMOS.map((d) => ({ key: d.key, types: premiumTypesOf(d.key), motion: premiumMotionOf(d.key), guide: PREMIUM_GUIDE[d.key] }));
const lib = { sections: premiumSectionIndex() as { id: string; pieces: string[] }[] };
const count = (query: string) => { const a = askFrom(new URLSearchParams(query)); return items.filter(fits(lib, a)).length; };

test('the brief reads and writes the address, and links from the old site still open a filled wall', () => {
  const a = askFrom(new URLSearchParams('section=pricing&motion=calm&for=law+firms&q=plans'));
  assert.deepEqual(askFrom(askTo(a)), a);
  // Every section chip the old Premium page had.
  for (const s of ['hero', 'pricing', 'testimonials', 'projects', 'story', 'product', 'menu', 'contact', 'footer', 'gallery']) assert.ok(count(`section=${s}`) > 0, s);
  assert.equal(count('section=projects'), count('section=project-list'));
  assert.ok(count('type=card') > 0 && count('pattern=one-in-focus') > 0 && count('motion=bold') > 0);
  assert.equal(count(''), PREMIUM_DEMOS.length);
  assert.ok(count('section=pricing&motion=calm') > 0, 'a calm pricing section');
});

test('every print the site names is there, for pieces that exist', () => {
  const prints = JSON.parse(readFileSync(new URL('src/prints.json', web), 'utf8')) as Record<string, number>;
  const keys = new Set(PREMIUM_DEMOS.map((d) => d.key));
  for (const [key, best] of Object.entries(prints)) {
    assert.ok(keys.has(key), `${key} is a piece`);
    assert.ok(best >= 1 && best <= 4, key);
    for (const f of ['1', '2', '3', '4', 'small', 'large']) assert.ok(existsSync(new URL(`public/prints/${key}-${f}.webp`, web)), `${key}-${f}.webp`);
  }
});

test('the opening wall, shown before the library loads, says what the library says', () => {
  const opening = JSON.parse(readFileSync(new URL('src/opening.json', web), 'utf8')) as { key: string; title: string; site: string; url: string }[];
  assert.ok(opening.length >= 12);
  for (const o of opening) {
    const d = PREMIUM_DEMOS.find((x) => x.key === o.key);
    assert.ok(d, `${o.key} is a piece`);
    assert.deepEqual([o.title, o.site, o.url], [d.title, premiumCredit(d).site?.name, premiumCredit(d).site?.url], o.key);
  }
});
