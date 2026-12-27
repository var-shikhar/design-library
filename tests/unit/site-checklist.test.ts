import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findSiteField, SITE_FIELDS, siteChecklistMarkdown } from '#core/recreate/premiumSiteChecklist.ts';
import { premiumDesignSkillMarkdown } from '#core/recreate/premiumDesignSkill.ts';

// What a complete site needs: the field list, how a business word finds its field, and the design skill's step 8.

test('every field has pages and essentials, and ids are unique', () => {
  assert.ok(SITE_FIELDS.length >= 13);
  assert.equal(new Set(SITE_FIELDS.map((f) => f.id)).size, SITE_FIELDS.length);
  for (const f of SITE_FIELDS) assert.ok(f.pages.length >= 5 && f.essentials.length >= 4 && f.pages[0]!.startsWith('Home'), f.id);
});

test('a business word finds its field; the longest alias wins', () => {
  const cases: [string, string | null][] = [['salon', 'salon'], ['café', 'restaurant'], ['coffee shop', 'restaurant'], ['wine bar', 'pub'], ['law firm', 'law'],
    ['dental clinic', 'medical'], ['architecture studio', 'architecture'], ['yoga studio', 'gym'], ['tech conference', 'events'], ['car launch', 'automotive'],
    ['boutique hotel', 'hotel'], ['tax accountant', 'accountant'], ['online course', 'school'], ['online shop', 'shop'], ['spaceship', null], ['', null]];
  for (const [w, id] of cases) assert.equal(findSiteField(w)?.id ?? null, id, w);
});

test('one field keeps the general list and drops the other fields', () => {
  const md = siteChecklistMarkdown({ field: 'gym' });
  assert.ok(md.includes('## Every site') && md.includes('(`gym`)') && !md.includes('(`hotel`)'));
  const none = siteChecklistMarkdown({ field: 'spaceship' });
  assert.ok(none.includes('No field list fits') && none.includes('## By field'));
});

test('the design skill has the completeness step before the critique, with every field', () => {
  const md = premiumDesignSkillMarkdown({ origin: 'https://x.test' });
  const step = md.slice(md.indexOf('## 8. Make it complete'), md.indexOf('## 9. Critique before you finish'));
  assert.ok(step.length > 500, 'step 8 is there and comes before the critique');
  for (const want of ['href="#"', 'confirmation', '404', 'privacy', 'meta description', 'skip link', 'https://x.test/api/v1/premium/site-checklist']) assert.ok(step.includes(want), want);
  for (const f of SITE_FIELDS) assert.ok(step.includes(`(\`${f.id}\`)`), f.id);
});

test('the design skill teaches that calm means restrained motion, not none, with calm examples and the critique line', () => {
  const md = premiumDesignSkillMarkdown({ origin: 'https://x.test' });
  const step = md.slice(md.indexOf('## 2. '), md.indexOf('## 3. '));
  assert.ok(step.includes('Calm means restrained motion, not none'), 'the lesson sits in the motion step');
  for (const want of ['Every page of every site', 'rule draws across', 'counts up once', 'reading line', 'lifts a few pixels', 'glide']) assert.ok(step.includes(want), want);
  const critique = md.slice(md.indexOf('## 9. '), md.indexOf('## 10. '));
  assert.match(critique, /\*\*Motion:\*\*[^\n]*calm means restrained motion, not none/);
});
