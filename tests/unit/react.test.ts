import { test } from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import { htmlToReact, styleToObject, componentName } from '#core/export/react.ts';

// The React export is checked by compiling what it writes. Nothing here reaches another website.

function compiles(jsx: string): void {
  const out = ts.transpileModule(jsx, { reportDiagnostics: true, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 }, fileName: 'C.jsx' });
  const errs = (out.diagnostics ?? []).map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n'));
  assert.deepEqual(errs, [], `JSX should compile:\n${jsx}`);
}

test('names and inline styles become what React expects', () => {
  assert.equal(componentName('Pricing plans, two tiers'), 'PricingPlansTwoTiers');
  assert.match(componentName('3 column grid'), /^[A-Z]/);
  const s = styleToObject('color: red; --brand: #fff; -webkit-line-clamp: 2; background-image: url("a.png")');
  assert.match(s, /color: "red"/);
  assert.match(s, /"--brand": "#fff"/);
  assert.match(s, /WebkitLineClamp/);
});

test('attributes are renamed, SVG keeps its case, and void tags close', () => {
  const r = htmlToReact('<div class="p-4" tabindex="0" data-x="1" aria-label="Box"><label for="e">Email</label><input id="e" type="checkbox" checked disabled><img src="a.svg" alt=""><br><svg viewBox="0 0 24 24" stroke-width="2"><path d="M0 0"/></svg></div>', { name: 'Box' });
  for (const want of ['className="p-4"', 'tabIndex="0"', 'data-x="1"', 'aria-label="Box"', 'htmlFor="e"', 'defaultChecked', 'disabled', '<br />', 'viewBox="0 0 24 24"', 'strokeWidth="2"', '<img src="a.svg" alt="" />']) assert.ok(r.jsx.includes(want), want);
  assert.ok(!/\bclass=|\bfor=/.test(r.jsx));
  assert.match(r.jsx, /export default function Box\(\)/);
  compiles(r.jsx);
});

test('form values become defaults, so the component does not lock its fields', () => {
  const r = htmlToReact('<form><select name="s"><option>a</option><option selected>b</option></select><textarea name="t">Hi there</textarea><input value="x"></form>', { name: 'Form' });
  assert.match(r.jsx, /<select name="s" defaultValue="b">/);
  assert.match(r.jsx, /<textarea name="t" defaultValue="Hi there" \/>/);
  assert.match(r.jsx, /<input defaultValue="x" \/>/);
  assert.ok(!/selected/.test(r.jsx));
  compiles(r.jsx);
});

test('scripts and event handlers are dropped with a note, and text is escaped', () => {
  const r = htmlToReact('<div onclick="alert(1)"><script>alert(2)</script><p>Price {per} month & more <b>now</b></p><!-- a note --></div>', { name: 'Safe' });
  assert.ok(!/alert|onclick|onClick/.test(r.jsx));
  assert.ok(r.notes.some((n) => /script/i.test(n)));
  assert.ok(r.notes.some((n) => /handler|on\w+/i.test(n)));
  assert.match(r.jsx, /\{\/\* a note \*\/\}/);
  compiles(r.jsx);
});

test('a style block moves to its own CSS file', () => {
  const r = htmlToReact('<style>.card{padding:1rem}</style>\n<section class="card"><h2>Title</h2></section>', { name: 'Card', styling: 'css' });
  assert.equal(r.css?.trim(), '.card{padding:1rem}');
  assert.equal(r.files.css, 'Card.css');
  assert.match(r.jsx, /import '\.\/Card\.css';/);
  assert.ok(!/<style/.test(r.jsx));
  assert.match(r.jsx, /return \(\n\s+<section className="card">/, 'one root needs no fragment');
  compiles(r.jsx);
});

test('several roots are wrapped in a fragment, and Tailwind is named in the notes', () => {
  const r = htmlToReact('<h2>One</h2><p>Two</p>', { name: 'Two', styling: 'tailwind', credit: 'From a test.' });
  assert.match(r.jsx, /<>[\s\S]*<\/>/);
  assert.match(r.jsx, /^\/\/ From a test\./);
  assert.ok(r.notes.some((n) => /Tailwind/.test(n)));
  compiles(r.jsx);
});

test('a short run of text keeps its spaces on one line, with no {" "} wrapping', () => {
  const r = htmlToReact('<p><strong class="x"> $30 </strong><span>\n  per month\n</span></p>', { name: 'Price' });
  assert.match(r.jsx, /<strong className="x"> \$30 <\/strong>/);
  assert.match(r.jsx, /<span> per month <\/span>/);
  assert.ok(!/\{" /.test(r.jsx));
  compiles(r.jsx);
});
