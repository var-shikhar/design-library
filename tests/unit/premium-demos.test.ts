import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PREMIUM_DEMOS, premiumDemoUrl } from '../../packages/core/src/recreate/premiumDemos.ts';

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
