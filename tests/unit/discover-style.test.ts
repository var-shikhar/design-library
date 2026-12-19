import { test } from 'node:test';
import assert from 'node:assert/strict';
import { styleFromHtml, styleWithoutPage, kindOf } from '#core/services/discoverStyle.ts';

// Style notes come from page code only; these pages are local strings, so nothing reaches another site.
const PAGE = `<!doctype html><html lang="en"><head>
<meta name="theme-color" content="#0b0b0c"><meta name="generator" content="Webflow">
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=Inter:wght@400" rel="stylesheet">
<script src="https://cdn.example/gsap.min.js"></script><script src="https://cdn.example/three.module.js"></script>
<title>Buy our amazing secret product today</title></head>
<body><section>a</section><section>b</section><section>c</section><section>d</section><video src="x.mp4"></video>
<h1>Our very own marketing words that must never be copied</h1></body></html>`;

test('style notes read theme, fonts, motion and builder from the page code', () => {
  const s = styleFromHtml(PAGE, 'online shop', '2026-12-19T00:00:00Z');
  assert.equal(s.theme, 'dark');
  assert.deepEqual(s.fonts.slice(0, 2), ['Playfair Display', 'Inter']);
  assert.equal(s.type_style, 'mixed');
  assert.ok(s.motion.includes('GSAP animation') && s.motion.includes('3D or WebGL') && s.motion.includes('video'));
  assert.equal(s.built_with, 'Webflow');
  assert.equal(s.length, 'medium');
  assert.match(s.mood ?? '', /immersive/);
  assert.match(s.line, /^Online shop · dark theme · mixed type \(Playfair Display, Inter\)/);
  assert.match(s.line, /\(inferred\)$/);
});

test('icon fonts are not listed as type', () => {
  const s = styleFromHtml('<html><head><style>.i{font-family:webflow-icons} .j{font-family:"Font Awesome 6 Free"} body{font-family:Inter}</style></head><body></body></html>', null);
  assert.deepEqual(s.fonts, ['Inter']);
});

test('style notes keep none of the page text', () => {
  const s = JSON.stringify(styleFromHtml(PAGE, null));
  for (const words of ['amazing secret', 'marketing words', 'never be copied']) assert.ok(!s.includes(words), words);
});

test('a light page with a sans font reads as clean and minimal', () => {
  const s = styleFromHtml('<html><head><meta name="theme-color" content="#ffffff"><style>body{font-family:"Neue Montreal",sans-serif}</style></head><body></body></html>', 'portfolio');
  assert.equal(s.theme, 'light');
  assert.deepEqual(s.fonts, ['Neue Montreal']);
  assert.equal(s.mood, 'clean, minimal');
});

test('a stylesheet adds the background and the most used font', () => {
  const css = 'html,body{background-color:rgb(12, 12, 14)} h1{font-family:"Editorial New",serif} p{font-family:Inter,sans-serif} .a{font-family:Inter}';
  const s = styleFromHtml('<html><head></head><body><section></section></body></html>', 'agency or studio', '2026-12-19T00:00:00Z', css);
  assert.equal(s.theme, 'dark');
  assert.deepEqual(s.fonts, ['Inter', 'Editorial New']);
  assert.equal(s.type_style, 'mixed');
});

test('fonts and colours set through CSS variables are read', () => {
  const css = ':root{--paper:#f6f3ee;--serif:"Canela",Georgia,serif;--sans:Inter,sans-serif} body{background:var(--paper);font-family:var(--sans)} h1,h2{font-family:var(--serif)} h3{font-family:var(--serif)}';
  const s = styleFromHtml('<html><body></body></html>', null, '2026-12-19T00:00:00Z', css);
  assert.equal(s.theme, 'light');
  assert.deepEqual(s.fonts, ['Canela', 'Inter']);
});

test('a page we could not read gets only its kind and a plain note', () => {
  const s = styleWithoutPage('agency or studio', 'The site asks robots not to read this page.');
  assert.equal(s.line, 'Agency or studio · no style details: the page could not be read');
  assert.equal(styleWithoutPage(null, 'x').line, 'no style details: the page could not be read');
});

test('the kind of site comes from the gallery filing', () => {
  assert.equal(kindOf('https://example.com/', ['link-out', 'one-page-love', 'landing-page', 'portfolio']), 'portfolio');
  assert.equal(kindOf('https://example.com/', ['link-out', 'httpster']), null);
});
