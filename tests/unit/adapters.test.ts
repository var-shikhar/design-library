import { test } from 'node:test';
import assert from 'node:assert/strict';
import { robotsAllows } from '#core/adapters/robots.ts';
import { rankPages, parseSitemap, parseBulkCsv, parseBulkJson, extractLinks, pageTypeOf } from '#core/adapters/discovery.ts';
import { readZip, safeEntryName } from '#core/adapters/zip.ts';
import { sniffUpload, inlineAssets, imageSize, orderHtmlEntries } from '#core/adapters/upload.ts';
import { makeZip, TINY_PNG } from '../helpers/zip.ts';

test('robots.txt: longest rule wins, Allow wins ties, agent groups and wildcards work', () => {
  const txt = `User-agent: *\nDisallow: /private\nAllow: /private/open\nDisallow: /*.pdf$\n\nUser-agent: OtherBot\nDisallow: /`;
  assert.equal(robotsAllows(txt, '/'), true);
  assert.equal(robotsAllows(txt, '/private/x'), false);
  assert.equal(robotsAllows(txt, '/private/open/page'), true);
  assert.equal(robotsAllows(txt, '/files/a.pdf'), false);
  assert.equal(robotsAllows(txt, '/files/a.pdf?x=1'), true);
  assert.equal(robotsAllows(txt, '/anything', 'otherbot'), false);
  assert.equal(robotsAllows('User-agent: *\nDisallow:', '/x'), true);
  assert.equal(robotsAllows('', '/x'), true);
});

test('page identification keeps the start page, prefers one page per kind and skips sign-in and assets', () => {
  const base = 'https://studio.example/';
  const links = [
    'https://studio.example/projects/kiln-yard', 'https://studio.example/projects', 'https://studio.example/signin',
    'https://studio.example/pricing', 'https://studio.example/brochure.pdf', 'https://studio.example/about',
    'https://studio.example/journal', 'https://studio.example/account/settings', 'https://studio.example/misc',
  ];
  const r = rankPages(base, links, 4, (u) => !u.endsWith('/journal'));
  assert.deepEqual(r.map((p) => new URL(p.url).pathname), ['/', '/projects', '/pricing', '/about']);
  assert.equal(r[0].reason, 'start page');
  const all = rankPages(base, links, 20).map((p) => new URL(p.url).pathname);
  assert.ok(!all.includes('/signin') && !all.includes('/brochure.pdf') && !all.includes('/account/settings'));
  assert.equal(pageTypeOf('https://x.example/docs/intro'), 'docs');
});

test('links are same-origin only and lose fragments', () => {
  const html = `<a href="/a#top">a</a><a href="https://other.example/">x</a><a href="b">b</a><a href="mailto:q@example.com">m</a>`;
  assert.deepEqual(extractLinks(html, 'https://site.example/dir/'), ['https://site.example/a', 'https://site.example/dir/b']);
});

test('sitemaps, CSV and JSON lists parse', () => {
  const sm = parseSitemap(`<?xml version="1.0"?><urlset><url><loc> https://a.example/ </loc></url><url><loc>https://a.example/b</loc></url></urlset>`);
  assert.deepEqual(sm.urls, ['https://a.example/', 'https://a.example/b']);
  assert.deepEqual(parseSitemap(`<sitemapindex><sitemap><loc>https://a.example/s1.xml</loc></sitemap></sitemapindex>`).sitemaps, ['https://a.example/s1.xml']);
  const csv = parseBulkCsv('url,title,worlds\nhttps://a.example/,"Studio, Ltd",editorial-luxury;swiss-modernist\n# comment\nhttps://b.example/,,');
  assert.equal(csv.length, 2);
  assert.equal(csv[0].title, 'Studio, Ltd');
  assert.deepEqual(csv[0].worlds, ['editorial-luxury', 'swiss-modernist']);
  assert.equal(parseBulkCsv('https://a.example/\nhttps://b.example/').length, 2);
  assert.deepEqual(parseBulkJson('["https://a.example/", {"url":"https://b.example/","tags":["x"]}]').map((r) => r.url), ['https://a.example/', 'https://b.example/']);
  assert.throws(() => parseBulkJson('{"url":1}'), /array/);
});

test('ZIP reader handles stored and deflated entries and refuses unsafe paths', () => {
  for (const deflate of [false, true]) {
    const z = readZip(makeZip({ 'site/index.html': '<html></html>', 'site/a.css': 'body{}' }, { deflate }));
    assert.equal(z.get('site/a.css')!.toString(), 'body{}');
  }
  assert.equal(safeEntryName('../../etc/passwd'), null);
  assert.equal(safeEntryName('/abs/file'), null);
  assert.equal(safeEntryName('C:/x'), null);
  assert.equal(safeEntryName('a/./b.html'), 'a/b.html');
  assert.throws(() => readZip(makeZip({ '../evil.html': 'x' })), /Unsafe path/);
  assert.throws(() => readZip(makeZip({ 'big.txt': 'x'.repeat(2000) }), { maxEntries: 10, maxTotalBytes: 1000, maxEntryBytes: 1000 }), /larger than/);
  assert.throws(() => readZip(Buffer.from('not a zip at all, definitely not')), /not a ZIP/);
});

test('uploads are typed from their bytes, not their names', () => {
  assert.equal(sniffUpload(Buffer.from('<!DOCTYPE html><html></html>'), 'x.bin'), 'html');
  assert.equal(sniffUpload(TINY_PNG, 'shot.html'), 'png');
  assert.equal(sniffUpload(makeZip({ 'a.html': '' }), 'a.png'), 'zip');
  assert.equal(sniffUpload(Buffer.from('%PDF-1.7 ...'), 'doc'), 'pdf');
  assert.throws(() => sniffUpload(Buffer.from('MZ\x90\x00 executable'), 'setup.exe'), /Upload an HTML file/);
  assert.deepEqual(imageSize(TINY_PNG), { width: 2, height: 2 });
});

test('static-site uploads are made self-contained without reaching outside the archive', () => {
  const files = new Map<string, Buffer>([
    ['site/css/main.css', Buffer.from('body{background:url(../img/bg.png)} .x{background:url(https://cdn.example/y.png)}')],
    ['site/img/bg.png', TINY_PNG],
    ['site/img/logo.png', TINY_PNG],
  ]);
  const html = `<html><head><link rel="stylesheet" href="css/main.css"><link rel="stylesheet" href="css/missing.css"></head>
    <body><img src="img/logo.png" srcset="img/logo@2x.png 2x"><img src="../../etc/passwd"><img src="https://cdn.example/z.png"></body></html>`;
  const r = inlineAssets(html, 'site/index.html', files);
  assert.match(r.html, /<style data-from="site\/css\/main.css">/);
  assert.match(r.html, /url\("data:image\/png;base64,/);
  assert.match(r.html, /https:\/\/cdn.example\/y.png/); // remote references are left for the sanitizer and network guard
  assert.match(r.html, /<img src="data:image\/png;base64,[^"]+">/);
  assert.ok(!r.html.includes('srcset'));
  assert.deepEqual(r.missing, ['site/css/missing.css']);
  assert.deepEqual(orderHtmlEntries(['b/about.html', 'site/index.html', 'notes.txt', 'site/zz.html']), ['site/index.html', 'b/about.html', 'site/zz.html']);
});
