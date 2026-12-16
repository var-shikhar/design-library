import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseUiverse, uiversePage, UIVERSE, UIVERSE_PILOT } from '#core/recreate/uiverse.ts';
import { recreateHtml } from '#core/recreate/html.ts';
import { estimateDifficulty } from '#core/services/retrieval.ts';
import { previewBackground } from '#core/services/preview.ts';

const FILE = `<button class="btn">Follow me</button>
<style>
/* From Uiverse.io by someone - Tags: simple, Hover Effect, button */
.btn { padding: 1em 2em; border-radius: 8px; }
.btn::after { content: "Subscribe"; }
</style>`;

test('a Uiverse element file gives its author, tags, markup and CSS', () => {
  const el = parseUiverse('Buttons/fallback_tall-owl-12.html', FILE)!;
  assert.equal(el.author, 'someone');
  assert.equal(el.slug, 'tall-owl-12');
  assert.deepEqual(el.tags, ['simple', 'hover-effect', 'button']);
  assert.equal(el.markup, '<button class="btn">Follow me</button>');
  assert.ok(!el.css.includes('From Uiverse'), 'the credit comment is moved into the provenance, not the CSS');
  assert.match(el.css, /\.btn \{ padding/);
  assert.equal(UIVERSE.elementUrl(el.author, el.slug), 'https://uiverse.io/someone/tall-owl-12');
});

test('a file without exactly one style block, or with a bad name, is skipped', () => {
  assert.equal(parseUiverse('Buttons/a_b.html', '<button class="bg-blue-500">Tailwind</button>'), null);
  assert.equal(parseUiverse('Buttons/a_b.html', '<b>x</b><style>a{}</style><style>b{}</style>'), null);
  assert.equal(parseUiverse('Buttons/noauthor.html', FILE), null);
  assert.equal(parseUiverse('Buttons/a_b.html', '<style>a{}</style>'), null);
  // Without the credit comment the file name gives the author.
  assert.equal(parseUiverse('Buttons/maker_x-1.html', '<b>x</b><style>b{color:red}</style>')!.author, 'maker');
});

test('the page keeps the style inside the body and credits the author; words, including CSS content, are replaced', () => {
  const page = uiversePage(parseUiverse('Buttons/x_tall-owl-12.html', FILE)!);
  assert.match(page, /<body>[\s\S]*<style>[\s\S]*Uiverse\.io element by someone \(MIT licence\)[\s\S]*<\/style><\/body>/);
  const { html, changes } = recreateHtml(page);
  assert.ok(!/Follow me/.test(html), 'button text replaced');
  assert.ok(!/Subscribe/.test(html), 'content: strings with words replaced');
  assert.ok(changes.some((c) => /text/i.test(c)));
});

test('the pilot list is plain data with known backgrounds and no duplicates', () => {
  assert.ok(UIVERSE_PILOT.length >= 30);
  assert.equal(new Set(UIVERSE_PILOT.map((p) => p.path)).size, UIVERSE_PILOT.length);
  for (const p of UIVERSE_PILOT) {
    assert.match(p.path, /^[A-Za-z0-9._/-]+\.html$/);
    assert.ok(['#f5f5f4', '#212121'].includes(p.background));
  }
});

test('difficulty is a rough estimate from size, animation and states', () => {
  assert.equal(estimateDifficulty('<button>x</button><style>b{color:red}</style>'), 'simple');
  assert.equal(estimateDifficulty(`<div></div><style>@keyframes s{to{opacity:0}} ${'a{}'.repeat(1500)}</style>`), 'advanced');
  assert.equal(estimateDifficulty(`<div></div><style>${'a{color:red}'.repeat(300)}</style>`), 'intermediate');
  assert.equal(estimateDifficulty(''), undefined);
});

test('a preview background must be six hex digits', () => {
  assert.equal(previewBackground('212121'), '#212121');
  assert.equal(previewBackground('#FfFfFf'), '#ffffff');
  for (const bad of ['red', '#fff', 'url(x)', '1;background:url(x)', null, 42]) assert.equal(previewBackground(bad), null);
});

import { allowsFraming, codepenEmbed, shareImage } from '#core/services/discover.ts';

test('frame rules: no rule or an open frame-ancestors allows a live view; anything else does not', () => {
  assert.equal(allowsFraming({}), true);
  assert.equal(allowsFraming({ 'x-frame-options': 'DENY' }), false);
  assert.equal(allowsFraming({ 'x-frame-options': 'SAMEORIGIN' }), false);
  assert.equal(allowsFraming({ 'content-security-policy': "default-src 'self'; frame-ancestors 'self'" }), false);
  assert.equal(allowsFraming({ 'content-security-policy': 'frame-ancestors *' }), true);
  assert.equal(allowsFraming({ 'content-security-policy': "default-src 'self'" }), true);
});

test('CodePen pens get their official click-to-run embed; other links get none', () => {
  assert.equal(codepenEmbed('https://codepen.io/someone/pen/abcDEF'), 'https://codepen.io/someone/embed/preview/abcDEF?default-tab=result');
  assert.equal(codepenEmbed('https://codepen.io/someone/details/abcDEF?x=1'), 'https://codepen.io/someone/embed/preview/abcDEF?default-tab=result');
  assert.equal(codepenEmbed('https://evil.test/someone/pen/abcDEF'), null);
  assert.equal(codepenEmbed('https://codepen.io/a/pen/x"onload=1'), null);
});

test('a share image must be an https address on a public host', () => {
  const page = (u: string) => `<head><meta property="og:image" content="${u}"></head>`;
  assert.equal(shareImage(page('/img/share.png'), 'https://site.test/work'), 'https://site.test/img/share.png');
  assert.equal(shareImage(page('http://site.test/a.png'), 'https://site.test/'), null);
  assert.equal(shareImage(page('https://127.0.0.1/a.png'), 'https://site.test/'), null);
  assert.equal(shareImage(page('javascript:alert(1)'), 'https://site.test/'), null);
  assert.equal(shareImage('<head></head>', 'https://site.test/'), null);
  assert.equal(shareImage('<meta name="twitter:image" content="https://cdn.site.test/t.jpg">', 'https://site.test/'), 'https://cdn.site.test/t.jpg');
});
