import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DEMO_CSP } from '#core/security/demoCsp.ts';
import { servePublic, PUBLIC_DIR } from '../../scripts/serve-public.ts';

// Every form on every sample site must fire its submit event under the live site's page security header (DEMO_CSP).
// Without allow-forms in its sandbox the browser drops the submit before any script sees it, so no form ever reached
// its confirmation on the live site while local checks (served with no header) passed. Local pages only; no outside sites.

test('the sample page header lets forms fire their submit event but never sends them', () => {
  assert.match(DEMO_CSP, /sandbox allow-scripts allow-forms(;|$)/);
  assert.match(DEMO_CSP, /form-action 'none'/);
  assert.match(DEMO_CSP, /connect-src 'none'/);
  assert.doesNotMatch(DEMO_CSP, /allow-same-origin/);
});

const SAMPLES = path.join(PUBLIC_DIR, 'samples');
const pagesWithForms = readdirSync(SAMPLES, { withFileTypes: true }).filter((d) => d.isDirectory()).flatMap((d) =>
  readdirSync(path.join(SAMPLES, d.name)).filter((f) => f.endsWith('.html') && /<form[\s>]/i.test(readFileSync(path.join(SAMPLES, d.name, f), 'utf8')))
    .map((f) => `${d.name}/${f}`));
const chromium = [process.env.DIL_CHROMIUM, '/tmp/chromium'].find((p) => p && existsSync(p));

test('every sample form fires its submit event under the live page header (needs a local Chromium)', { skip: chromium ? false : 'no Chromium found (set DIL_CHROMIUM)' }, async () => {
  assert.ok(pagesWithForms.length > 0, 'some sample pages have forms');
  const { chromium: pw } = await import('playwright-core');
  const server = await servePublic(0);
  const port = (server.address() as { port: number }).port;
  const browser = await pw.launch({ executablePath: chromium!, args: ['--no-sandbox'] });
  const failed: string[] = [];
  try {
    const page = await browser.newPage();
    for (const p of pagesWithForms) {
      const res = await page.goto(`http://127.0.0.1:${port}/samples/${p}`, { waitUntil: 'load' });
      assert.match(String(res?.headers()['content-security-policy']), /allow-forms/, `${p} is served with the live header`);
      const fired = await page.evaluate(() => [...document.forms].map((f) => {
        let ok = false;
        const spy = (e: Event) => { ok = true; e.preventDefault(); e.stopImmediatePropagation(); };
        f.addEventListener('submit', spy, { capture: true });
        f.noValidate = true;
        try { f.requestSubmit(); } catch { /* a form without a submit button: requestSubmit still works with no argument */ }
        f.removeEventListener('submit', spy, { capture: true });
        return ok;
      }));
      fired.forEach((ok, i) => { if (!ok) failed.push(`${p} form ${i + 1}`); });
    }
  } finally { await browser.close(); server.close(); }
  assert.deepEqual(failed, [], `forms that never fire their submit event: ${failed.join(', ')}`);
  console.log(`checked ${pagesWithForms.length} sample pages with forms`);
});
