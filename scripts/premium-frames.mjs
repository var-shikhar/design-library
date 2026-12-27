#!/usr/bin/env node
// Still frames for the Premium pieces: four small pictures per piece that show its interaction in order.
// It opens only OUR OWN demo pages, from a local static server, drives each piece with its own trigger
// (scroll, cursor, click or drag) and saves apps/web/public/frames/<key>-<n>.jpg (n = 1..4).
//
// Usage (from the repo root):
//   (cd apps/web/public && nohup python3 -m http.server 8767 >/tmp/http8767.log 2>&1 &)
//   node scripts/premium-frames.mjs                 # every piece in PREMIUM_DEMOS
//   node scripts/premium-frames.mjs key-one key-two # only these pieces (e.g. new ones)
// Options by environment: FRAMES_BASE (default http://127.0.0.1:8767), CHROMIUM (default /tmp/chromium).
// FRAMES_NOGL=1 draws without a graphics chip: many times faster, for every piece that uses no WebGL.
// FRAMES_RAW=<folder> saves large clean PNGs there instead (no hint or credit pill), for scripts/studio-prints.py.
//
// A piece without an entry in SPECS below gets a default input sequence from its trigger in PREMIUM_GUIDE.
// After each piece it prints how much the frames differ; "no visible change" means the sequence needs tuning.

import { chromium } from '../node_modules/playwright-core/index.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, 'apps', 'web', 'public', 'frames');
const BASE = process.env.FRAMES_BASE || 'http://127.0.0.1:8767';
const CHROMIUM = process.env.CHROMIUM || '/tmp/chromium';
const W = 960, H = 600;            // the viewport each piece is driven in
const OUT_W = 640, OUT_H = 400;    // the saved picture, scaled down
const MAX_BYTES = 40 * 1024;
const RAW = process.env.FRAMES_RAW || '';
const RAW_SCALE = Number(process.env.FRAMES_SCALE) || 5 / 3; // 960 px wide pages saved 1600 px wide

const { PREMIUM_DEMOS, PREMIUM_GUIDE } = await import('../packages/core/src/recreate/premiumDemos.ts');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Scroll with the wheel in small steps, like a person would. */
async function wheel(page, total, { steps = 10, gap = 35 } = {}) {
  for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, total / steps); await wait(gap); }
}
async function path(page, pts, steps = 12) { for (const [x, y] of pts) await page.mouse.move(x, y, { steps }); }
async function centre(page, sel, i = 0) {
  const b = await page.locator(sel).nth(i).boundingBox();
  if (!b) throw new Error(`no box for ${sel}[${i}]`);
  return [b.x + b.width / 2, b.y + b.height / 2];
}
async function drag(page, from, to, steps = 16) {
  await page.mouse.move(from[0], from[1]); await page.mouse.down();
  await page.mouse.move(to[0], to[1], { steps }); await page.mouse.up();
  // A drag across text selects it in some pieces; clear that so the picture shows the piece, not the selection.
  await page.evaluate(() => getSelection()?.removeAllRanges());
}
/** Start a move and return while it is still going, so a picture can catch the motion. */
function moving(page, to, steps = 30) { return page.mouse.move(to[0], to[1], { steps }); }

/**
 * Per piece: `first` is how long to wait after load before frame 1; `acts` are the three inputs before frames 2-4.
 * Each act leaves the page ready for its picture. Keep them in step with the "what happens" steps in premiumSteps.ts.
 */
const SPECS = {
  'fortune-ring': { first: 1500, acts: [
    async (p) => { const b = await centre(p, '#again'); await p.mouse.click(b[0], b[1]); await wait(420); },
    async () => { await wait(1700); },
    async (p) => { const [cx, cy] = await centre(p, '#ring'); const box = await p.locator('#ring').boundingBox(); const r = box.width * .4; await drag(p, [cx + r, cy - r * .2], [cx + r * .2, cy + r], 18); await wait(120); },
  ] },
  'oversize-claim': { first: 1500, acts: [
    async (p) => { await wheel(p, 560); await wait(1400); },
    async (p) => { await wheel(p, 640); await wait(1400); },
    async (p) => { await wheel(p, 1100); await wait(1900); await path(p, [[W * .55, H * .7]], 10); await wait(700); },
  ] },
  'leader-menu': { first: 1500, acts: [
    async (p) => { const r = await centre(p, '.row', 1); await path(p, [r], 10); await wait(1300); },
    async (p) => { const t = await centre(p, '.tab', 2); await p.mouse.click(t[0], t[1]); await wait(820); },
    async (p) => { await wait(1300); const r = await centre(p, '.row', 2); await path(p, [r], 10); await wait(1300); },
  ] },
  'many-hands': { first: 1500, acts: [
    async (p) => { const c = await centre(p, '.chip', 1); await path(p, [c], 10); await wait(1100); },
    async (p) => { await path(p, [[W * .67, H * .58]], 12); await wait(900); },
    async (p) => { const c = await centre(p, '.chip', 9); await path(p, [c], 10); await p.mouse.click(c[0], c[1]); await wait(1100); },
  ] },
  'signal-from-noise': { first: 1500, acts: [
    async (p) => { await wheel(p, 780); await wait(1500); },
    async (p) => { await wheel(p, 410); await wait(2600); },
    async (p) => { await wheel(p, 1190); await wait(2800); },
  ] },
  'clear-skies': { first: 1500, acts: [
    async (p) => { await wheel(p, 700); await wait(1400); },
    async (p) => { await wheel(p, 640); await wait(1500); },
    async (p) => { await wheel(p, 900); await wait(1900); await path(p, [[W * .3, H * .75], [W * .45, H * .82]], 10); await wait(500); },
  ] },
  'sound-fan': { first: 800, acts: [
    async (p) => { await wheel(p, 700); await wait(1500); },
    async (p) => { await p.mouse.move(330, 150); await path(p, [[560, 40], [860, 150]], 9); await wait(40); },
    async (p) => { await p.mouse.click(880, 540); await wait(1600); },
  ] },
  'dot-matrix-reveal': { first: 700, acts: [
    async () => wait(2800),
    async (p) => { await path(p, [[120, 230], [480, 200]], 10); await path(p, [[760, 240]], 8); await wait(60); },
    async (p) => { await p.mouse.move(900, 560); await wait(700); await p.mouse.click(900, 560); await wait(900); },
  ] },
  'liquid-distortion': { first: 1500, acts: [
    async (p) => { await p.mouse.move(150, 300); await wait(200); const m = moving(p, [520, 330], 14); await wait(90); await m; },
    async (p) => { const m = moving(p, [820, 200], 10); await wait(60); await m; },
    async (p) => { await path(p, [[300, 500]], 8); await wait(50); },
  ] },
  'particle-morph': { first: 2600, acts: [
    async (p) => { await p.mouse.click(900, 560); await wait(2700); },
    async (p) => { await path(p, [[380, 200], [480, 280], [560, 330]], 10); await wait(40); },
    async (p) => { await p.mouse.move(900, 560); await p.mouse.click(900, 560); await wait(2700); },
  ] },
  'record-wall': { first: 1800, acts: [
    async (p) => { await p.mouse.move(...await centre(p, '.item', 0), { steps: 8 }); await wait(900); },
    async (p) => { const [x, y] = await centre(p, '.item', 3); await p.mouse.move(x, y, { steps: 8 }); await p.mouse.move(x + 40, y - 30, { steps: 6 }); await wait(900); },
    async (p) => { await p.mouse.move(...await centre(p, '.item', 6), { steps: 8 }); await wait(900); },
  ] },
  'rift-transition': { first: 1500, acts: [
    async (p) => { await p.mouse.click(W / 2, H / 2); await wait(800); },
    async () => wait(1000),
    async () => wait(2300),
  ] },
  'floral-scramble': { first: 500, acts: [
    async () => wait(3000),
    async (p) => { await p.mouse.move(...await centre(p, 'h1 .w', 1), { steps: 6 }); await wait(260); },
    async (p) => { await path(p, [[200, 150], [500, 300], [800, 150], [700, 450]], 10); await wait(80); },
  ] },
  'grid-collage': { first: 1800, acts: [
    async (p) => { await p.mouse.click(W / 2, H / 2); await wait(550); },
    async () => wait(1200),
    async (p) => { await p.mouse.click(W / 2, H / 2); await wait(1600); },
  ] },
  'book-flip': { first: 2000, acts: [
    async (p) => { const [x, y] = await centre(p, '#book'); await p.mouse.click(x + 60, y); await wait(600); },
    async () => wait(1000),
    async (p) => { const [x, y] = await centre(p, '#book'); await drag(p, [x + 120, y], [x - 120, y], 10); await wait(1600); },
  ] },
  'warped-grid': { first: 1500, acts: [
    async (p) => { await path(p, [[250, 470]], 14); await wait(700); },
    async (p) => { await path(p, [[480, 380]], 14); await wait(700); },
    async (p) => { await path(p, [[760, 300]], 14); await wait(700); },
  ] },
  'walkthrough-zoom': { first: 1500, acts: [
    async (p) => { await wheel(p, 700); await wait(1800); },
    async (p) => { await wheel(p, 900); await wait(1800); },
    async (p) => { await wheel(p, 900); await wait(1800); },
  ] },
  'word-swap-hero': { first: 1200, acts: [
    async (p) => { await path(p, [[60, 300]], 10); await wait(1100); },
    async (p) => { await path(p, [[930, 60]], 14); await wait(1300); },
    async (p) => { await path(p, [[700, 580]], 12); await wait(1200); },
  ] },
  'sticker-peel': { first: 1500, acts: [
    async (p) => { const x = 0.70 * W, y = 0.26 * H; await p.mouse.move(x + 45, y); await p.mouse.down(); await p.mouse.move(x - 10, y + 10, { steps: 12 }); await wait(120); },
    async (p) => { await p.mouse.move(470, 330, { steps: 18 }); await wait(400); },
    async (p) => { await p.mouse.up(); await wait(700); },
  ] },
  'guitar-strings': { first: 1200, acts: [
    async (p) => { await p.mouse.move(420, 300); await p.mouse.move(470, 590, { steps: 10 }); await wait(60); },
    async (p) => { await wait(900); const y = H * 0.56 + 2 * Math.min(54, (H * 0.36) / 5); await p.mouse.move(480, y); await p.mouse.down(); await p.mouse.move(520, y + 22, { steps: 8 }); await wait(150); },
    async (p) => { const y = H * 0.56 + 2 * Math.min(54, (H * 0.36) / 5); await p.mouse.move(540, y + 60, { steps: 6 }); await p.mouse.up(); await wait(90); },
  ] },
  'liquid-cursor-reveal': { first: 1500, acts: [
    async (p) => { await path(p, [[300, 250], [480, 330]], 10); await wait(60); },
    async (p) => { await path(p, [[600, 220], [640, 380], [420, 420], [380, 260], [560, 300]], 8); await wait(60); },
    async () => wait(2500),
  ] },
  'page-flythrough': { first: 1200, acts: [
    async (p) => { await wheel(p, 300); await wait(1600); },
    async (p) => { await wheel(p, 280); await wait(1600); },
    async (p) => { await wheel(p, 560); await wait(1800); },
  ] },
  'click-momentum': { first: 1200, acts: [
    async (p) => { await p.mouse.click(W / 2, H / 2); await wait(250); },
    async () => wait(900),
    async (p) => { await wait(1500); await p.mouse.click(180, 420); await wait(350); },
  ] },
  'particle-disintegration': { first: 1200, acts: [
    async (p) => { await wheel(p, 400); await wait(1200); },
    async (p) => { await wheel(p, 300); await wait(1200); },
    async (p) => { await wheel(p, 500); await wait(1400); },
  ] },
  'genie-scroll': { first: 1200, acts: [
    async (p) => { await wheel(p, 330); await wait(1300); },
    async (p) => { await wheel(p, 300); await wait(1300); },
    async (p) => { await wheel(p, 500); await wait(1500); },
  ] },
  'product-flip': { first: 1500, acts: [
    async (p) => { await wheel(p, 430); await wait(1600); },
    async (p) => { await wheel(p, 420); await wait(1600); },
    async (p) => { await wheel(p, 420); await p.mouse.move(800, 150, { steps: 8 }); await wait(1600); },
  ] },
  'hyperspace-tunnel': { first: 1200, acts: [
    async (p) => { await wheel(p, 1400, { steps: 28, gap: 30 }); },
    async (p) => { await p.click('[data-mode=swirl]'); await wait(800); await wheel(p, 1400, { steps: 28, gap: 30 }); },
    async (p) => { await wheel(p, -1400, { steps: 28, gap: 30 }); },
  ] },
  'proximity-bind': { first: 1500, acts: [
    async (p) => { await p.mouse.move(W * .5, H * .3); await wheel(p, 380); await wait(1200); },
    async (p) => { await wheel(p, 900); await wait(700); },
    async (p) => { await p.mouse.click(W * .5, H * .3); await wait(1300); },
  ] },
  'glyph-ice': { first: 1500, acts: [
    async (p) => { await drag(p, [W * .55, H / 2], [W * .75, H * .46]); await wait(500); },
    async (p) => { for (let i = 0; i < 3; i++) await path(p, [[W * .55, H * .42], [W * .7, H * .5], [W * .6, H * .62], [W * .66, H * .45]], 16); await wait(400); },
    async (p) => { await p.mouse.click(W * .63, H * .53); await wait(1200); },
  ] },
  'clip-path-reveal': { first: 1200, acts: [
    async (p) => { await wheel(p, 300); await wait(1100); },
    async (p) => { await wheel(p, 330); await wait(1100); },
    async (p) => { await wheel(p, 600); await wait(1400); },
  ] },
  'cylinder-carousel': { first: 1200, acts: [
    async (p) => { await drag(p, [200, 350], [700, 350], 14); await wait(120); },
    async () => wait(900),
    async (p) => { await drag(p, [800, 350], [150, 360], 10); await wait(200); },
  ] },
  'elastic-scroll': { first: 1200, acts: [
    async (p) => { await wheel(p, 1600, { steps: 16, gap: 16 }); },
    async () => wait(1600),
    async (p) => { await wheel(p, -1400, { steps: 14, gap: 16 }); },
  ] },
  'staircase-strips': { first: 1200, acts: [
    async (p) => { await wheel(p, 350); await wait(1300); },
    async (p) => { await wheel(p, 450); await wait(1300); },
    async (p) => { await wheel(p, 800); await wait(1500); },
  ] },
  'darkroom-develop': { first: 1200, acts: [
    async (p) => { await wheel(p, 1000); await wait(1600); },
    async (p) => { await wheel(p, 1200); await wait(2000); },
    async (p) => { await p.locator('button.light').click(); await wait(500); },
  ] },
  'material-monogram': { first: 1200, acts: [
    async (p) => { const S = Math.min(W * .3, H * .34), x0 = W / 2 - S, y0 = H * .46 - S; await p.mouse.move(x0 + S * .5, y0 + S * .5, { steps: 6 }); await wait(700); },
    async (p) => { const S = Math.min(W * .3, H * .34), x0 = W / 2 - S, y0 = H * .46 - S; await p.mouse.move(x0 + S * 1.5, y0 + S * .5, { steps: 6 }); await wait(700); },
    async (p) => { const S = Math.min(W * .3, H * .34), x0 = W / 2 - S, y0 = H * .46 - S; await p.mouse.move(x0 + S * .5, y0 + S * 1.5, { steps: 6 }); await p.mouse.move(x0 + S * 1.5, y0 + S * 1.5, { steps: 6 }); await wait(700); },
  ] },
  'fold-send': { first: 1500, acts: [
    async (p) => { await p.locator('#send').click(); await wait(1100); },
    async () => wait(800),
    async () => wait(1800),
  ] },
  'digit-roll': { first: 1500, acts: [
    async (p) => { await p.mouse.move(...await centre(p, '#cities .city', 1), { steps: 6 }); await wait(450); },
    async () => wait(1000),
    async (p) => { await p.mouse.move(...await centre(p, '#cities .city', 4), { steps: 6 }); await wait(1400); },
  ] },
  'fanned-cards': { first: 1500, acts: [
    async (p) => { await p.mouse.move(...await centre(p, '#deck .card', 0), { steps: 8 }); await wait(800); },
    async (p) => { const [x, y] = await centre(p, '#deck .card', 2); await p.mouse.move(x, y, { steps: 8 }); await p.mouse.move(x + 30, y - 40, { steps: 4 }); await wait(800); },
    async (p) => { await p.mouse.click(...await centre(p, '#deck .card', 2)); await wait(1300); },
  ] },
  'letter-roll-menu': { first: 1500, acts: [
    async (p) => { await p.mouse.move(...await centre(p, '#menu li', 0), { steps: 6 }); await wait(900); },
    async (p) => { await p.mouse.move(...await centre(p, '#menu li', 2), { steps: 6 }); await wait(900); },
    async (p) => { await p.mouse.move(...await centre(p, '#menu li', 4), { steps: 6 }); await wait(900); },
  ] },
  'still-life-light': { first: 1500, acts: [
    async (p) => { await path(p, [[120, 120]], 14); await wait(700); },
    async (p) => { await path(p, [[880, 140]], 20); await wait(700); },
    async (p) => { await p.mouse.click(0.52 * W, 0.79 * H - 40); await wait(220); },
  ] },
  'proof-wall': { first: 1500, acts: [
    async (p) => { await wheel(p, 620); await wait(1400); },
    async (p) => { await wheel(p, 1240); await wait(1600); },
    async (p) => { await p.locator('#rail button').nth(6).click(); await wait(1800); },
  ] },
  'search-cloud': { first: 1500, acts: [
    async (p) => { await path(p, [[100, 90]], 14); await wait(900); },
    async (p) => { await p.locator('#q').click(); await p.keyboard.type('ceram', { delay: 60 }); await wait(1100); },
    async (p) => { await p.locator('#q').fill(''); await p.keyboard.type('lamp', { delay: 60 }); await p.mouse.move(860, 520, { steps: 10 }); await wait(1100); },
  ] },
  'pulse-story': { first: 1500, acts: [
    async (p) => { await wheel(p, 450); await wait(1300); },
    async (p) => { await wheel(p, 800); await wait(1300); },
    async (p) => { await wheel(p, 1000); await wait(1400); },
  ] },
  'focus-ladder': { first: 1500, acts: [
    async (p) => { await wheel(p, 380); await wait(1500); },
    async (p) => { await drag(p, [700, 380], [380, 380], 16); await wait(1500); },
    async (p) => { await p.mouse.click(90, 380); await wait(1500); },
  ] },
  'price-ladder': { first: 1500, acts: [
    async (p) => { const b = await p.locator('#seats').boundingBox(); await p.mouse.click(b.x + 2, b.y + b.height / 2); await wait(900); },
    async (p) => { const b = await p.locator('#seats').boundingBox(); await drag(p, [b.x + 2, b.y + b.height / 2], [b.x + b.width * 0.35, b.y + b.height / 2], 10); await wait(900); },
    async (p) => { await p.locator('#yearly').click(); const b = await p.locator('#seats').boundingBox(); await p.mouse.click(b.x + b.width * 0.97, b.y + b.height / 2); await wait(900); },
  ] },
  'channel-dive': { first: 1500, acts: [
    async (p) => { await p.mouse.move(W / 2, H / 2); await wheel(p, 150); await wait(80); },
    async (p) => { await wait(1300); await wheel(p, 260); await wait(1500); },
    async (p) => { await wheel(p, 260); await wait(1500); },
  ] },
  'filter-gate': { first: 1500, acts: [
    async (p) => { await drag(p, [W * .72, H * .55], [W * .42, H * .55]); await wait(1200); },
    async (p) => { await path(p, [[W * .3, H * .58]], 10); await wait(700); },
    async (p) => { const [x, y] = await centre(p, '#swap'); await p.mouse.click(x, y); await wait(900); },
  ] },
  'workbench-hero': { first: 1500, acts: [
    async (p) => { const [x, y] = await centre(p, '#k-weight'); await drag(p, [x, y], [x + 70, y]); await wait(300); },
    async (p) => { const [x, y] = await centre(p, '#k-mix'); await drag(p, [x, y], [x + 75, y]); const [a, b] = await centre(p, '#k-rot'); await drag(p, [a, b], [a + 60, b]); await wait(300); },
    async (p) => { const [x, y] = await centre(p, '#pat .bar'); await drag(p, [x, y], [x - 120, y + 30]); await wait(600); },
  ] },
  'crowd-spot': { first: 1500, acts: [
    async (p) => { await path(p, [[133, 470]], 12); await wait(900); },
    async (p) => { await path(p, [[240, 465], [293, 470]], 10); await wait(900); },
    async (p) => { await path(p, [[500, 465], [613, 470]], 10); await wait(1700); },
  ] },
  'pebble-cairn': { first: 1500, acts: [
    async (p) => { await p.mouse.move(W * .5, H * .5); await wheel(p, 380); await wait(1400); },
    async (p) => { await wheel(p, 300); await wait(1400); },
    async (p) => { await wheel(p, 700); await wait(1900); await path(p, [[W * .44, H * .71]], 10); await wait(400); },
  ] },
  'field-plates': { first: 1500, acts: [
    async (p) => { const b = await centre(p, '#openIdx'); await p.mouse.click(b[0], b[1]); await wait(700); const r = await centre(p, '#list li', 4); await path(p, [r], 10); await wait(900); },
    async (p) => { const r = await centre(p, '#list li', 4); await p.mouse.click(r[0], r[1]); await wait(330); },
    async () => { await wait(2200); },
  ] },
  'declassified': { first: 1500, acts: [
    async (p) => { await p.mouse.move(W * .3, H * .6); await wheel(p, 450); await wait(1500); },
    async (p) => { await wheel(p, 1300, { steps: 14 }); await wait(1600); },
    async (p) => { await wheel(p, 2600, { steps: 20 }); await wait(2200); },
  ] },
  'format-fan-out': { first: 1500, acts: [
    async (p) => { const b = await p.locator('#t-hue').boundingBox(); await drag(p, [b.x + b.width * .05, b.y + b.height / 2], [b.x + b.width * .62, b.y + b.height / 2]); await wait(260); },
    async (p) => { for (const id of ['#t-scale', '#t-weight']) { const b = await p.locator(id).boundingBox(); await drag(p, [b.x + b.width * .5, b.y + b.height / 2], [b.x + b.width * .95, b.y + b.height / 2]); } await wait(900); },
    async (p) => { const c = await centre(p, '.board', 0); await p.mouse.click(c[0], c[1]); await wait(1100); },
  ] },
  'exploded-view': { first: 1500, acts: [
    async (p) => { const b = await p.locator('#track').boundingBox(); await drag(p, [b.x + 2, b.y + b.height / 2], [b.x + b.width * .45, b.y + b.height / 2]); await wait(1300); },
    async (p) => { const b = await p.locator('#track').boundingBox(); await drag(p, [b.x + b.width * .45, b.y + b.height / 2], [b.x + b.width, b.y + b.height / 2]); await wait(1300); const r = await centre(p, '#rows tr', 10); await path(p, [r], 10); await wait(500); },
    async (p) => { const c = await centre(p, '#flat'); await p.mouse.click(c[0], c[1]); await wait(1900); },
  ] },
  'tag-grid': { first: 1500, acts: [
    async (p) => { await path(p, [[W * .3, H * .5]], 12); await wait(1400); },
    async (p) => { await path(p, [[W * .5, H * .46]], 12); await wait(1400); },
    async (p) => { await p.mouse.click(W * .5, H * .46); await path(p, [[W * .7, H * .5]], 12); await wait(1400); },
  ] },
  'prop-sandwich': { first: 1500, acts: [
    async (p) => { await path(p, [[W * .5, H * .08]], 6); await wheel(p, 700); await wait(1500); },
    async (p) => { await path(p, [[W * .47, H * .5]], 12); await wait(1100); },
    async (p) => { await p.mouse.click(W * .47, H * .5); await path(p, [[W * .5, H * .08]], 8); await wait(1300); },
  ] },
  'ink-rise': { first: 1500, acts: [
    async (p) => { await path(p, [[W * .95, H * .9]], 6); await wheel(p, 520); await wait(1500); },
    async (p) => { await wheel(p, 700); await wait(1500); },
    async (p) => { await wheel(p, 1100); await wait(1200); await path(p, [[W * .55, H * .6]], 12); await wait(1100); },
  ] },
  'slope-settle': { first: 1500, acts: [
    async (p) => { await path(p, [[W * .5, H * .7]], 6); await wheel(p, 900); await wait(1500); },
    async (p) => { await wheel(p, 900); await wait(1500); },
    async (p) => { await wheel(p, 1400); await wait(1600); },
  ] },
  'two-worlds': { first: 1500, acts: [
    async (p) => { const [x, y] = await centre(p, '#sw'); await p.mouse.click(x, y); await wait(760); },
    async () => { await wait(2400); },
    async (p) => { const [x, y] = await centre(p, '#sw'); await p.mouse.click(x, y); await wait(700); },
  ] },
  'goal-switch': { first: 1500, acts: [
    async (p) => { const b = await p.locator('.track').boundingBox(); await p.mouse.move(b.x + 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width * .31, b.y + b.height / 2, { steps: 10 }); await wait(500); },
    async (p) => { await p.mouse.up(); await wait(1500); },
    async (p) => { await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press('3'); await wait(1700); },
  ] },
  'capsule-chain': { first: 1500, acts: [
    async (p) => { await path(p, [[W * .97, H * .1]], 6); await wheel(p, 520); await wait(1500); },
    async (p) => {
      for (const [fx, fy] of [[.71, .445], [.64, .49], [.68, .465], [.75, .41], [.6, .5], [.73, .43], [.66, .48], [.77, .39], [.62, .5]]) {
        await path(p, [[W * fx, H * fy]], 6); await wait(120);
        if (await p.evaluate(() => document.body.classList.contains('over'))) break;
      }
      await wait(900);
    },
    async (p) => { const m = await p.evaluate(() => [window.DEMO.pointer.x, window.DEMO.pointer.y]); await p.mouse.click(m[0], m[1]); await path(p, [[W * .97, H * .1]], 8); await wheel(p, 260); await wait(1400); },
  ] },
  'void-figure': { first: 1500, acts: [
    async (p) => { await path(p, [[W * .9, H * .8]], 6); await wheel(p, 520); await wait(1600); },
    async (p) => { await path(p, [[W * .53, H * .53]], 10); await wait(1300); },
    async (p) => { const [x, y] = await centre(p, '#show'); await p.mouse.click(x, y); await wait(1200); },
  ] },
  'gather-strip': { first: 1500, acts: [
    async (p) => { await path(p, [[W * .5, H * .5]], 6); await wheel(p, 700); await wait(1100); },
    async (p) => { await wheel(p, 1400); await wait(1700); },
    async (p) => { const [x, y] = await centre(p, '#slots i', 1); await path(p, [[x, y]], 10); await wait(300); await p.mouse.click(x, y); await wait(700); },
  ] },
  'colour-memory': { first: 1500, acts: [
    async (p) => { await path(p, [[W * .5, H * .3]], 8); await wait(500); await p.mouse.down(); await wait(560); },
    async () => { await wait(1400); },
    async (p) => { await p.mouse.up(); await wait(900); await p.mouse.click(W * .5, H * .3); await wait(520); },
  ] },
  'finish-roll': { first: 1500, acts: [
    async (p) => { const b = await centre(p, '#sw button', 1); await p.mouse.click(b[0], b[1]); await wait(470); },
    async (p) => { await p.mouse.move(W * .5, H * .45); await wheel(p, 200, { steps: 2 }); await wait(1500); },
    async (p) => { const b = await centre(p, '#sw button', 3); await p.mouse.click(b[0], b[1]); await wait(1300); await path(p, [[W * .72, H * .45]], 10); await wait(700); },
  ] },
  'pocket-demo': { first: 1500, acts: [
    async (p) => { const b = await centre(p, '#steps button', 0); await p.mouse.click(b[0], b[1]); await wait(1250); },
    async (p) => { await wait(1500); const c = await centre(p, '#chaps button', 1); await p.mouse.click(c[0], c[1]); await wait(300); const b = await centre(p, '#steps button', 0); await p.mouse.click(b[0], b[1]); await wait(1550); },
    async (p) => { await wait(1500); const c = await centre(p, '#chaps button', 2); await p.mouse.click(c[0], c[1]); await wait(300); const b = await centre(p, '#steps button', 2); await p.mouse.click(b[0], b[1]); await wait(2300); },
  ] },
  'set-the-table': { first: 1500, acts: [
    async (p) => { const a = await centre(p, '.obj svg', 0); const t = await p.evaluate(() => { const m = document.getElementById('scene').getScreenCTM(); return [m.a * 470 + m.e, m.d * 330 + m.f]; }); await p.mouse.move(a[0], a[1]); await p.mouse.down(); await p.mouse.move(t[0], t[1], { steps: 14 }); await wait(350); },
    async (p) => { await p.mouse.up(); await wait(500); const a = await centre(p, '.obj svg', 3); const t = await p.evaluate(() => { const m = document.getElementById('scene').getScreenCTM(); return [m.a * 640 + m.e, m.d * 200 + m.f]; }); await drag(p, a, t, 14); await wait(1000); },
    async (p) => { for (const k of ['2', '6', '8', '5', '3', '7']) { await p.keyboard.press(k); await wait(140); } await wait(1700); },
  ] },
  'toss-stack': { first: 1500, acts: [
    async (p) => { const c = await centre(p, '.cardx', 0); await p.mouse.move(c[0], c[1]); await p.mouse.down(); await p.mouse.move(c[0] + 150, c[1] + 24, { steps: 12 }); await wait(250); },
    async (p) => { const m = await p.evaluate(() => [window.DEMO.pointer.x, window.DEMO.pointer.y]); await p.mouse.move(m[0] + 160, m[1] + 10, { steps: 3 }); await p.mouse.up(); await wait(1500); },
    async (p) => { const b = await centre(p, '#next'); await p.mouse.click(b[0], b[1]); await wait(1500); },
  ] },
  'pass-and-stamp': { first: 1500, acts: [
    async (p) => { const c = await centre(p, '#pass'); await p.mouse.move(c[0], c[1] - 40); await p.mouse.down(); await p.mouse.move(c[0] + 170, c[1] + 10, { steps: 12 }); await wait(160); },
    async (p) => { await p.mouse.up(); await wait(700); await p.mouse.move(W * .7, H * .5, { steps: 8 }); await p.mouse.down(); await wait(620); },
    async (p) => { await p.mouse.up(); await wait(200); for (const [x, y] of [[.62, .78], [.86, .36], [.52, .2]]) { await p.mouse.move(W * x, H * y, { steps: 4 }); await p.mouse.down(); await wait(560); await p.mouse.up(); await wait(120); } const c = await centre(p, '#pass'); await p.mouse.move(c[0], c[1] + 30, { steps: 4 }); await wait(500); },
  ] },
  'three-make-one': { first: 1500, acts: [
    async (p) => { const c = await centre(p, '#board .cell', 7); await path(p, [c], 12); await wait(700); },
    async (p) => { const c = await centre(p, '#board .cell', 7); await p.mouse.click(c[0], c[1]); await wait(2400); },
    async (p) => { const a = await centre(p, '#board .cell', 0); await p.mouse.click(a[0], a[1]); await wait(500); const c = await centre(p, '#board .cell', 13); await path(p, [c], 10); await wait(300); await p.mouse.click(c[0], c[1]); await wait(2700); await path(p, [[W * .2, H * .9]], 6); await wait(400); },
  ] },
  'brace-yourself': { first: 1500, acts: [
    async (p) => { const c = await centre(p, '#ready'); await p.mouse.move(c[0], c[1]); await p.mouse.down(); await p.waitForFunction(() => /translate/.test(document.getElementById('gate').style.transform), null, { timeout: 5000 }); await wait(260); },
    async (p) => { await p.mouse.up(); await wait(1300); },
    async (p) => { await p.mouse.move(W * .75, H * .5); await p.mouse.down(); await p.mouse.move(W * .3, H * .5, { steps: 10 }); await p.mouse.up(); await wait(140); },
  ] },
  'layer-the-park': { first: 1500, acts: [
    async (p) => { const c = await centre(p, '#tg button', 0); await p.mouse.click(c[0], c[1]); await wait(650); },
    async (p) => { await p.keyboard.press('2'); await p.keyboard.press('3'); await wait(1600); },
    async (p) => { await p.keyboard.press('4'); await p.keyboard.press('5'); await wait(1500); await p.keyboard.press(' '); await wait(260); },
  ] },
  'keep-the-good-bits': { first: 1500, acts: [
    async (p) => { for (const w of ['fog,', 'slow', 'tide.', 'gulls;', 'follow', 'you', 'home.', 'seals.']) { await p.locator('.kw', { hasText: w }).first().click(); await wait(70); } await wait(500); },
    async (p) => { const b = await centre(p, '#blackout'); await p.mouse.click(b[0], b[1]); await wait(1600); },
    async (p) => { const b = await centre(p, '#tobank'); await p.mouse.click(b[0], b[1]); await wait(1300); const a = await centre(p, '.tile', 7), t = await centre(p, '.tile', 0); await drag(p, a, [t[0] - 20, t[1]], 14); await wait(500); const q = await centre(p, '#post'); await p.mouse.click(q[0], q[1]); await wait(1800); },
  ] },
  'bloom-under-type': { first: 1500, acts: [
    async (p) => { await p.mouse.move(W * .36, H * .46); await p.mouse.down(); await wait(750); await p.mouse.up(); await wait(250); },
    async (p) => { await p.mouse.move(W * .7, H * .64); await p.mouse.down(); await wait(500); await p.mouse.move(W * .62, H * .3, { steps: 20 }); await wait(400); await p.mouse.up(); await wait(250); },
    async (p) => { await p.mouse.move(W * .5, H * .5); await wheel(p, 200, { steps: 4 }); await wait(1000); },
  ] },
  'sing-along-subtitles': { first: 1500, acts: [
    async (p) => { await p.mouse.move(W * .5, H * .5); await wheel(p, 130, { steps: 2 }); await wait(1000); },
    async (p) => { await p.mouse.move(W * .7, H * .35, { steps: 10 }); await wheel(p, 460, { steps: 5 }); await wait(1300); },
    async (p) => { const b = await centre(p, '#next'); await p.mouse.click(b[0], b[1]); await wait(500); await p.mouse.click(b[0], b[1]); await wait(1300); await p.mouse.move(W * .3, H * .6, { steps: 10 }); await wheel(p, 100, { steps: 1 }); await wait(1000); },
  ] },
  'pocket-finds': { first: 1500, acts: [
    async (p) => { const b = await centre(p, '.find[data-id=beetle]'); await p.mouse.move(b[0] + 70, b[1] + 50, { steps: 6 }); await p.mouse.move(b[0], b[1], { steps: 10 }); await wait(200); await p.mouse.click(b[0], b[1]); await wait(1100); },
    async (p) => { await p.mouse.move(W * .5, H * .5, { steps: 6 }); await wheel(p, 560, { steps: 7 }); await wait(500); for (const id of ['fossil', 'feather']) { const c = await centre(p, `.find[data-id=${id}]`); await p.mouse.move(c[0], c[1], { steps: 8 }); await p.mouse.click(c[0], c[1]); await wait(900); } await wait(300); },
    async (p) => { const t = await centre(p, '#tally'); await p.mouse.click(t[0], t[1]); await wait(1000); },
  ] },
  'weight-weather': { first: 1500, acts: [
    async (p) => { await path(p, [[W * .2, H * .3], [W * .34, H * .42]], 10); await wait(900); },
    async (p) => { await p.mouse.move(W * .74, H * .56, { steps: 4 }); await wait(140); },
    async (p) => { await wait(700); await p.mouse.click(W * .74, H * .56); await wait(500); await p.mouse.move(W * .3, H * .3, { steps: 10 }); await wait(700); await p.mouse.click(W * .3, H * .3); await wait(900); },
  ] },
  'press-kit-mark': { first: 1500, acts: [
    async (p) => { const m = await centre(p, '#crest'); await p.mouse.move(m[0], m[1], { steps: 8 }); await wait(2300); await p.mouse.click(m[0] + 4, m[1] + 4, { button: 'right' }); await wait(800); },
    async (p) => { const c = await centre(p, '.chip', 1); await p.mouse.move(c[0], c[1], { steps: 6 }); await p.mouse.click(c[0], c[1]); await wait(450); },
    async (p) => { const b = await centre(p, '.mi[data-act=svg]'); await p.mouse.move(b[0], b[1], { steps: 6 }); await p.mouse.click(b[0], b[1]); await wait(1100); },
  ] },
  'rack-focus': { first: 1500, acts: [
    async (p) => { await p.mouse.move(W * .3, H * .2); await wheel(p, 120, { steps: 2 }); await wait(170); },
    async (p) => { await wait(900); const c = await centre(p, '.mug', 3); await path(p, [c], 10); await wait(1100); },
    async (p) => { const c = await centre(p, '.mug', 3); await p.mouse.click(c[0], c[1]); await wait(1000); },
  ] },
  'porthole-companion': { first: 1500, acts: [
    async (p) => { await p.mouse.move(W * .5, H * .5); await wheel(p, 260, { steps: 3 }); await wait(420); },
    async (p) => { await wheel(p, 900, { steps: 6 }); await wait(1500); },
    async (p) => { const b = await centre(p, '#next'); await p.mouse.click(b[0], b[1]); await wait(800); await p.mouse.click(b[0], b[1]); await wait(800); const c = await centre(p, '#port'); await p.mouse.click(c[0], c[1]); await wait(1800); },
  ] },
  'window-match': { first: 1500, acts: [
    async (p) => { await p.locator('#chips button').nth(0).click(); await wait(1500); },
    async (p) => { await p.locator('#chips button').nth(4).click(); await wait(1600); },
    async (p) => { await p.locator('#q').click(); await p.keyboard.press('Control+A'); await p.keyboard.type('Bright bathroom, steamy, a dog', { delay: 25 }); await p.keyboard.press('Enter'); await wait(1600); },
  ] },
  'lit-districts': { first: 1500, acts: [
    async (p) => { const b = await p.locator('#cv').boundingBox(); await path(p, [[b.x + b.width * .21, b.y + b.height * .42]], 12); await wait(500); },
    async (p) => { const b = await p.locator('#cv').boundingBox(); await p.mouse.click(b.x + b.width * .21, b.y + b.height * .42); await wait(420); },
    async (p) => { await p.locator('.stop').nth(3).click(); await wait(1900); },
  ] },
  'filed-under': { first: 1500, acts: [
    async (p) => { await p.mouse.move(W * .3, 30); await wheel(p, 360, { steps: 4 }); await wait(160); },
    async (p) => { await wheel(p, 1500, { steps: 12 }); await wait(1100); },
    async (p) => { await path(p, [[W * .45, H * .75]], 10); await wait(900); },
  ] },
  'lift-to-read': { first: 1500, acts: [
    async (p) => { const b = await p.locator('.obj').nth(0).boundingBox(); const c = [b.x + b.width * .5, b.y + b.height * .4]; await p.mouse.move(c[0], c[1]); await p.mouse.down(); await p.mouse.move(c[0] - 200, c[1] + 170, { steps: 14 }); await wait(180); },
    async (p) => { await p.mouse.up(); await wait(400); const b = await p.locator('.obj').nth(1).boundingBox(); await drag(p, [b.x + b.width / 2, b.y + b.height / 2], [b.x + b.width / 2 - 60, b.y + b.height / 2 + 200]); await wait(1100); },
    async (p) => { const c = await centre(p, '.pin', 0); await p.mouse.click(c[0], c[1]); await wait(900); },
  ] },
  'one-key': { first: 1500, acts: [
    async (p) => { await p.mouse.move(W * .5, H * .5); await p.mouse.wheel(0, 100); await wait(1400); },
    async (p) => { for (let i = 0; i < 3; i++) { await p.mouse.wheel(0, 100); await wait(520); } await wait(900); },
    async (p) => { for (let i = 0; i < 2; i++) { await p.mouse.wheel(0, 100); await wait(520); } await wait(1300); },
  ] },
  'front-page': { first: 1500, acts: [
    async (p) => { await p.mouse.move(W * .5, H * .5); await wheel(p, 420, { steps: 6 }); await wait(1000); },
    async (p) => { await wheel(p, 1400, { steps: 10 }); await wait(1800); },
    async (p) => { await p.locator('#sort button[data-k=date]').click(); await wait(900); const c = await centre(p, '#list .nr', 1); await path(p, [[c[0] - 60, c[1]]], 8); await wait(900); },
  ] },
  'counted-sentence': { first: 1500, acts: [
    async (p) => { await p.mouse.move(W * .5, H * .7); await p.mouse.wheel(0, 100); await wait(1200); },
    async (p) => { await p.locator('.chip[data-f=today]').click(); await wait(1200); },
    async (p) => { await p.locator('#sent .w[data-c=ladder]').click(); await wait(1300); },
  ] },
  'six-slips': { first: 1500, acts: [
    async (p) => { await p.locator('.chip').nth(1).click(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await wait(1000); },
    async (p) => { await p.locator('#print').click(); await wait(700); },
    async (p) => { await wait(2600); await p.locator('#table .slip').last().click(); await wait(900); },
  ] },
  'fold-index': { first: 1500, acts: [
    async (p) => { await p.mouse.move(W * .14, H * .6); await wheel(p, 300, { steps: 3 }); await wait(1200); },
    async (p) => { await p.locator('#add').click(); await wait(900); },
    async (p) => { await p.mouse.move(W * .14, H * .6); await wheel(p, -900, { steps: 6 }); await wait(1600); },
  ] },
  'six-stages': { first: 1500, acts: [
    async (p) => { const c = await centre(p, '.tile', 1); await p.mouse.click(c[0], c[1]); await wait(380); },
    async () => { await wait(2200); },
    async (p) => { await p.keyboard.press('ArrowRight'); await wait(2300); },
  ] },
  'day-spine': { first: 1500, acts: [
    async (p) => { const b = await p.locator('#t').boundingBox(); const y = b.y + b.height / 2; await drag(p, [b.x + b.width * .085, y], [b.x + b.width * .3, y], 14); await wait(500); },
    async (p) => { await p.locator('#go').click(); await wait(1300); },
    async (p) => { await p.locator('.r.now .it').first().click(); await wait(700); },
  ] },
  'strands': { first: 1500, acts: [
    async (p) => { const c = await centre(p, '#legend [data-s=night]'); await path(p, [c], 10); await wait(600); },
    async (p) => { const c = await centre(p, '#days [data-d=S]'); await path(p, [c], 8); await p.mouse.click(c[0], c[1]); await wait(900); },
    async (p) => { await p.locator('#legend [data-s=trans]').click(); await wait(700); await p.locator('#list .first .ent').first().click(); await wait(700); },
  ] },
  'whos-in-which-room': { first: 1500, acts: [
    async (p) => { await p.locator('#rooms [data-k=mill]').click(); await wait(900); },
    async (p) => { const c = await centre(p, '.p:not(.hide) .card', 1); await path(p, [c], 10); await wait(600); },
    async (p) => { const c = await centre(p, '.p:not(.hide) .card', 1); await p.mouse.click(c[0], c[1]); await wait(800); },
  ] },
  'what-happens-next': { first: 1500, acts: [
    async (p) => { await p.locator('#pc').click(); await p.keyboard.type('LN4 2QT', { delay: 20 }); await wait(900); },
    async (p) => { await p.locator('#bd').focus(); await p.keyboard.press('ArrowRight'); await wait(900); },
    async (p) => { await p.locator('#send').click(); await wait(1000); },
  ] },
  'distance-card': { first: 1500, acts: [
    async (p) => { const v = await centre(p, '.vig[data-spot=river] .pic'); await path(p, [v], 10); await wait(700); },
    async (p) => { const c = await centre(p, '.rt[data-i="2"]'); await path(p, [c], 10); await wait(700); },
    async (p) => { const c = await centre(p, '.rt[data-i="2"]'); await p.mouse.click(c[0], c[1]); await wait(1100); },
  ] },
  'trail-questions': { first: 1500, acts: [
    async (p) => { await p.locator('#q2').click(); await wait(900); },
    async (p) => { await p.locator('#find').click(); await p.keyboard.type('stop', { delay: 30 }); await wait(1000); },
    async (p) => { await p.locator('#find').fill(''); await p.locator('#q4').click(); await wait(1000); },
  ] },
};

/** A default sequence from the trigger, for pieces added later without a spec. */
function defaultSpec(trigger) {
  if (trigger === 'scroll') return { first: 1500, acts: [0, 1, 2].map(() => async (p) => { await wheel(p, 450); await wait(1400); }) };
  if (trigger === 'click') return { first: 1500, acts: [async (p) => { await p.mouse.click(W / 2, H / 2); await wait(500); }, async () => wait(900), async (p) => { await p.mouse.click(W * .3, H * .6); await wait(900); }] };
  if (trigger === 'drag') return { first: 1500, acts: [async (p) => { await drag(p, [W * .3, H / 2], [W * .6, H / 2]); await wait(200); }, async () => wait(900), async (p) => { await drag(p, [W * .7, H / 2], [W * .3, H * .55]); await wait(200); }] };
  return { first: 1500, acts: [[W * .25, H * .35], [W * .5, H * .55], [W * .78, H * .4]].map((pt) => async (p) => { await path(p, [pt], 14); await wait(600); }) };
}

/** Scale a PNG down and encode it as a JPEG under MAX_BYTES, in the browser (no image library needed). */
async function encode(tool, png) {
  return tool.evaluate(async ({ src, w, h, max }) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
    let q = 0.72, out = '';
    for (; q >= 0.3; q -= 0.07) { out = c.toDataURL('image/jpeg', q); if ((out.length - 23) * 0.75 <= max) break; }
    return out;
  }, { src: `data:image/png;base64,${png.toString('base64')}`, w: OUT_W, h: OUT_H, max: MAX_BYTES });
}
/** Mean difference between neighbouring frames, 0..255, measured on small copies. */
async function differences(tool, urls) {
  return tool.evaluate(async (list) => {
    const px = [];
    for (const u of list) {
      const img = new Image(); img.src = u; await img.decode();
      const c = document.createElement('canvas'); c.width = 160; c.height = 100; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 160, 100);
      px.push(g.getImageData(0, 0, 160, 100).data);
    }
    const out = [];
    for (let i = 1; i < px.length; i++) { let s = 0; for (let k = 0; k < px[i].length; k += 4) s += Math.abs(px[i][k] - px[i - 1][k]) + Math.abs(px[i][k + 1] - px[i - 1][k + 1]) + Math.abs(px[i][k + 2] - px[i - 1][k + 2]); out.push(s / (px[i].length / 4) / 3); }
    return out;
  }, urls);
}

const wanted = process.argv.slice(2);
const keys = wanted.length ? wanted : PREMIUM_DEMOS.map((d) => d.key);
const known = new Set(PREMIUM_DEMOS.map((d) => d.key));
for (const k of keys) if (!known.has(k)) { console.error(`unknown piece: ${k}`); process.exit(2); }

mkdirSync(RAW || OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROMIUM, headless: true, args: ['--no-sandbox', ...(process.env.FRAMES_NOGL ? ['--disable-gpu'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])] });
const tool = await (await browser.newContext()).newPage();
const flat = [];
for (const key of keys) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: RAW ? RAW_SCALE : 1, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  const spec = SPECS[key] ?? defaultSpec(PREMIUM_GUIDE[key]?.trigger?.[0] ?? 'cursor');
  try {
    await page.goto(`${BASE}/demos/${key}.html`, { waitUntil: 'load' });
    if (RAW) await page.addStyleTag({ content: '.demo-hint,.demo-credit{display:none!important}' });
    await wait(spec.first ?? 1500);
    const urls = [];
    for (let n = 1; n <= 4; n++) {
      if (n > 1) await spec.acts[n - 2](page);
      const png = await page.screenshot({ type: 'png', timeout: 120000 });
      const url = await encode(tool, png);
      if (RAW) { writeFileSync(join(RAW, `${key}-${n}.png`), png); urls.push(url); continue; }
      writeFileSync(join(OUT, `${key}-${n}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
      urls.push(url);
    }
    const diff = await differences(tool, urls);
    const still = diff.filter((d) => d < 1).length;
    if (still) flat.push(key);
    console.log(`${key}: frame changes ${diff.map((d) => d.toFixed(1)).join(' / ')}${still ? '  <- no visible change between some frames' : ''}`);
  } catch (e) {
    flat.push(key);
    console.error(`${key}: failed: ${e.message}`);
  } finally {
    await ctx.close();
  }
}
await browser.close();
if (flat.length) { console.log(`Check these pieces: ${flat.join(', ')}`); process.exitCode = 1; }
