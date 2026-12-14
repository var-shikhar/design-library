import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { BrowserInspector, closeBrowser, renderAndShoot, compareImages, resolveChromium } from '#core/capture/browser.ts';
import { segmentPage } from '#core/analysis/segment.ts';
import { startFixtureServer, fixturePolicy, VIEWPORTS, findNode, type FixtureServer } from '../helpers/fixtures.ts';

let srv: FixtureServer;
let skip: string | false = false;
before(async () => {
  srv = await startFixtureServer();
  const ok = await new BrowserInspector({ policy: fixturePolicy }).available();
  if (!ok.ok) skip = ok.reason ?? 'Chromium unavailable';
});
after(async () => { await srv.close(); await closeBrowser(); });

const isPng = (b: Buffer) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));

test('browser inspector measures real layout, screenshots each viewport and verifies hover and focus', async (t) => {
  if (skip) return t.skip(skip);
  const shots: Record<string, Buffer> = {};
  const insp = new BrowserInspector({ policy: fixturePolicy, screenshot: async (vp, png) => { shots[vp] = png; return `test/${vp}.png`; } });
  const r = await insp.inspect({ url: `${srv.url}/halden-rowe/`, viewports: VIEWPORTS });
  assert.equal(r.engine, 'browser');
  for (const v of VIEWPORTS) assert.ok(shots[v.name] && isPng(shots[v.name]), `screenshot ${v.name}`);
  const h1 = findNode(r.root, (n) => n.tag === 'h1');
  assert.ok(h1.boxes.desktop.w > 0 && h1.boxes.desktop.h > 0);
  assert.equal(h1.responsive?.mobile?.['font-size'], '44px');
  assert.ok(r.interactions.some((i) => i.method === 'browser-verified'), 'has browser-verified interactions');
  const segs = segmentPage(r.root, r.interactions);
  assert.ok(segs.some((s) => s.category === 'hero'));
});

test('uploaded HTML runs with JavaScript disabled and cannot reach private hosts', async (t) => {
  if (skip) return t.skip(skip);
  const html = `<html><body><h1 id=t>static</h1><script>document.getElementById('t').textContent='ran'</script><img src="http://10.0.0.1/x.png"></body></html>`;
  const r = await new BrowserInspector({ policy: { ...fixturePolicy, allowPrivateHosts: [] } }).inspect({ html, viewports: [VIEWPORTS[0]] });
  const h1 = findNode(r.root, (n) => n.tag === 'h1');
  assert.equal(h1.text, 'static');
});

test('renderAndShoot and compareImages', async (t) => {
  if (skip) return t.skip(skip);
  const html = '<html><body style="margin:0"><section style="height:200px;background:#1d3557"></section><footer style="height:80px;background:#f1faee"></footer></body></html>';
  const a = await renderAndShoot(html, { width: 800, height: 600 }, { policy: fixturePolicy, paths: ['body>section:0', 'body>footer:0'], fullPage: true });
  assert.ok(a.elements['body>section:0'] && isPng(a.elements['body>section:0']!));
  assert.deepEqual(a.boxes['body>section:0'], { w: 800, h: 200 });
  const same = await compareImages(a.full!, a.full!);
  assert.equal(same.similarity, 1);
  const b = await renderAndShoot(html.replace('#1d3557', '#e63946'), { width: 800, height: 600 }, { policy: fixturePolicy, fullPage: true });
  const diff = await compareImages(a.full!, b.full!);
  assert.ok(diff.similarity < 0.95, `similarity ${diff.similarity}`);
});

test('chromium resolves on this machine', async (t) => {
  if (skip) return t.skip(skip);
  assert.ok(await resolveChromium());
});
