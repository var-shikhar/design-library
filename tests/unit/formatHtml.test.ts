import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatHtml } from '../../apps/web/src/formatHtml.ts';

test('formatHtml puts one tag on a line and keeps short text with its tag', () => {
  const out = formatHtml('<header class="a"><div><a href="#">Nisi</a><img src="x.svg" alt=""><span></span></div></header>');
  assert.equal(out, [
    '<header class="a">',
    '  <div>',
    '    <a href="#">Nisi</a>',
    '    <img src="x.svg" alt="">',
    '    <span></span>',
    '  </div>',
    '</header>',
  ].join('\n'));
});

test('formatHtml leaves pre and textarea text alone and keeps > inside attribute values', () => {
  const out = formatHtml('<div><pre>a\n  b</pre><textarea>  x </textarea><p title="1 > 0">Hi</p></div>');
  assert.match(out, /<pre>a\n {2}b<\/pre>/);
  assert.match(out, /<textarea> {2}x <\/textarea>/);
  assert.match(out, /<p title="1 > 0">Hi<\/p>/);
});
