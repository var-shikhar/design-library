import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recreateHtml, loremize, cleanStylesheet } from '#core/recreate/html.ts';

// The recreate step on a small made-up page: nothing from another website is read.

const PAGE = `<!doctype html><html class="dark"><head><title>Acme Rocket Pricing</title>
<link rel="stylesheet" href="https://fonts.example.com/brand.css"><link rel="preconnect" href="https://cdn.example.com">
<script src="/component.js"></script><style>@import url("https://fonts.example.com/x.css"); .hero{background:url(https://img.example.com/a.jpg)}</style></head>
<body onload="steal()"><header><a href="https://acme.example/home" class="logo"><svg viewBox="0 0 120 30"><path fill="#ff500b" d="M0 0h10v10z"/></svg><span class="sr-only">Acme Rocket</span></a></header>
<h1 class="text-4xl">Supercharge Rockets</h1><p>Only 12k+ teams use Acme with 5GB storage.</p>
<img src="https://images.unsplash.com/photo.jpg" srcset="https://images.unsplash.com/photo.jpg 2x" alt="Rocket launching at dawn">
<ul><li><svg viewBox="0 0 24 24" stroke="currentColor"><path d="M4.5 12.75l6 6 9-13.5"/></svg>Unlimited launches</li></ul>
<form action="https://acme.example/subscribe"><input placeholder="Your email" value="Subscribe"><button onclick="go()">Join Acme</button></form>
<a href="javascript:alert(1)" style="background-image:url(https://x.example/y.png)">Read more</a>
<iframe src="https://video.example/embed"></iframe><noscript><img src="https://t.example/p.gif"></noscript>
<p><a href="https://twitter.example/acme"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M1 1h2v2z"/></svg><span class="sr-only">Twitter</span></a></p>
</body></html>`;

test('the copy keeps markup and classes but none of the words, pictures, logos, links or scripts', () => {
  const { html, changes } = recreateHtml(PAGE, { stylesheet: 'component.css', title: 'Pricing' });
  for (const word of ['Acme', 'Rocket', 'Supercharge', 'Unlimited', 'Subscribe', 'Twitter', 'launching', 'Read more']) assert.ok(!html.includes(word), `"${word}" should be gone`);
  for (const bad of ['<script', 'onload', 'onclick', 'javascript:', '<iframe', '<noscript', 'unsplash', 'fonts.example.com', 'acme.example', 'x.example', 'srcset', '#ff500b']) {
    assert.ok(!html.includes(bad), `"${bad}" should be gone`);
  }
  assert.match(html, /<h1 class="text-4xl">/);
  assert.match(html, /<img src="placeholder\.svg"/);
  assert.match(html, /<link rel="stylesheet" href="component\.css">/);
  assert.match(html, /<title>Pricing<\/title>/);
  assert.match(html, /12k\+/, 'a unit stuck to a number stays');
  assert.match(html, /5GB/);
  assert.match(html, /d="M4\.5 12\.75l6 6 9-13\.5"/, 'a plain UI icon stays');
  assert.equal((html.match(/opacity="0.3"/g) ?? []).length, 2, 'the logo and the social icon become plain shapes');
  assert.ok(!/class="dark"/.test(html));
  assert.match(html, /action="#"/);
  for (const c of ['removed <script>', 'replaced text', 'replaced pictures with a placeholder', 'replaced logos and brand icons with plain shapes', 'pointed links nowhere', 'removed event handlers']) {
    assert.ok(changes.includes(c), `changes should list "${c}"`);
  }
});

test('lorem replacement is stable and keeps capitals, digits and punctuation', () => {
  const a = loremize('Get STARTED today, Bob! It costs $30 /month.');
  assert.equal(a, loremize('Get STARTED today, Bob! It costs $30 /month.'));
  assert.match(a, /^[A-Z][a-z]+ [A-Z]{2,} [a-z]+, [A-Z][a-z]+! [A-Z][a-z]+ [a-z]+ \$30 \/[a-z]+\.$/);
  assert.ok(!/STARTED|today|Bob|costs|month/.test(a));
});

test('the stylesheet loses outside imports and files but keeps its rules and inline SVGs', () => {
  const css = '@import url("https://fonts.googleapis.com/css2?family=X");.a{color:red}.b{background:url(https://x.example/a.png)}.c{mask:url("data:image/svg+xml,%3Csvg%3E")}';
  const r = cleanStylesheet(css);
  assert.ok(!r.css.includes('googleapis') && !r.css.includes('x.example'));
  assert.match(r.css, /\.a\{color:red\}/);
  assert.match(r.css, /data:image\/svg\+xml/);
  assert.equal(r.removed.length, 2);
});
