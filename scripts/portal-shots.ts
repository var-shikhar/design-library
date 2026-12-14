// Signs in to a running portal and saves a screenshot of each page, for a quick visual check.
//   DIL_SHOT_EMAIL=... DIL_SHOT_PASSWORD=... node scripts/portal-shots.ts http://127.0.0.1:8080 out-dir
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const base = process.argv[2] ?? 'http://127.0.0.1:8080';
const out = process.argv[3] ?? '/tmp/portal-shots';
await mkdir(out, { recursive: true });
const exe = process.env.DIL_CHROMIUM_PATH ?? (existsSync('/tmp/chromium') ? '/tmp/chromium' : undefined);
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--disable-gpu', '--no-zygote'] });
const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
await page.goto(base + '/signin');
await page.getByLabel(/email/i).fill(process.env.DIL_SHOT_EMAIL!);
await page.getByLabel(/password/i).fill(process.env.DIL_SHOT_PASSWORD!);
await page.getByRole('button', { name: /sign in/i }).click();
await page.waitForTimeout(1200);
const paths = (process.env.DIL_SHOT_PATHS ?? '/,/components,/patterns,/interactions,/worlds,/tokens,/anti-patterns,/imports,/curation,/agents,/admin').split(',');
for (const p of paths) {
  await page.goto(base + p);
  await page.waitForTimeout(1200);
  const name = (p === '/' ? 'discover' : p.slice(1).replaceAll('/', '_'));
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: false });
  console.log(`${p}: ${await page.title()} — h1: ${(await page.locator('h1').first().textContent().catch(() => '')) ?? ''}`);
}
console.log(errors.length ? errors.join('\n') : 'no console errors');
await browser.close();
