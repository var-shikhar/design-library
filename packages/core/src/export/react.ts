import * as cheerio from 'cheerio';

/**
 * Turns a component's stored HTML into a React component, so people and agents can take it as JSX.
 *
 * It is a plain text conversion with no new packages: class becomes className, for becomes htmlFor,
 * inline styles become objects, void tags close themselves, SVG attributes are camelCased and form
 * values become their uncontrolled React form (defaultValue, defaultChecked). Scripts and inline event
 * handlers are dropped, because they never run in the library either. <style> blocks are moved out into
 * a CSS file that the component imports.
 */
export interface ReactExport {
  /** The component's function name, such as PricingPlansTwoTiers. */
  name: string;
  /** File names to save the code under. */
  files: { jsx: string; css?: string };
  jsx: string;
  /** CSS moved out of <style> blocks, if there was any. */
  css?: string;
  styling: string;
  notes: string[];
}

export interface ReactExportOptions {
  name: string;
  styling?: string;
  /** One line about where the code came from, written as a comment at the top. */
  credit?: string;
}

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

const BOOLEAN = new Set([
  'allowfullscreen', 'async', 'autofocus', 'autoplay', 'checked', 'controls', 'default', 'defer', 'disabled', 'formnovalidate',
  'hidden', 'inert', 'itemscope', 'loop', 'multiple', 'muted', 'nomodule', 'novalidate', 'open', 'playsinline', 'readonly',
  'required', 'reversed', 'selected',
]);

/** HTML attribute names whose React name is not just the same word. */
const RENAME: Record<string, string> = {
  class: 'className', for: 'htmlFor', tabindex: 'tabIndex', readonly: 'readOnly', maxlength: 'maxLength', minlength: 'minLength',
  colspan: 'colSpan', rowspan: 'rowSpan', autocomplete: 'autoComplete', autofocus: 'autoFocus', autoplay: 'autoPlay',
  enctype: 'encType', crossorigin: 'crossOrigin', srcset: 'srcSet', srcdoc: 'srcDoc', contenteditable: 'contentEditable',
  datetime: 'dateTime', spellcheck: 'spellCheck', accesskey: 'accessKey', novalidate: 'noValidate', formaction: 'formAction',
  formmethod: 'formMethod', formnovalidate: 'formNoValidate', formtarget: 'formTarget', inputmode: 'inputMode', usemap: 'useMap',
  frameborder: 'frameBorder', allowfullscreen: 'allowFullScreen', playsinline: 'playsInline', cellpadding: 'cellPadding',
  cellspacing: 'cellSpacing', 'http-equiv': 'httpEquiv', 'accept-charset': 'acceptCharset', charset: 'charSet',
  referrerpolicy: 'referrerPolicy', fetchpriority: 'fetchPriority', enterkeyhint: 'enterKeyHint', itemscope: 'itemScope',
  itemprop: 'itemProp', itemtype: 'itemType', itemid: 'itemID', itemref: 'itemRef', marginheight: 'marginHeight',
  marginwidth: 'marginWidth', nomodule: 'noModule', popovertarget: 'popoverTarget', popovertargetaction: 'popoverTargetAction',
  'xlink:href': 'xlinkHref', 'xlink:title': 'xlinkTitle', 'xml:space': 'xmlSpace', 'xml:lang': 'xmlLang', 'xmlns:xlink': 'xmlnsXlink',
  hreflang: 'hrefLang', mediagroup: 'mediaGroup', radiogroup: 'radioGroup', 'clip-path': 'clipPath',
};

const camel = (s: string) => s.replace(/[-:]([a-z0-9])/g, (_m, c: string) => c.toUpperCase());

function attrName(name: string, inSvg: boolean): string {
  const n = name.toLowerCase();
  if (RENAME[n]) return RENAME[n];
  if (n.startsWith('aria-') || n.startsWith('data-')) return n;
  // SVG and the rest: stroke-width -> strokeWidth. Mixed-case SVG names such as viewBox stay as they are.
  if (n.includes('-') || n.includes(':')) return camel(n);
  return inSvg ? name : n;
}

/** Splits a style string on semicolons that are not inside brackets or quotes (data: URLs have them). */
function splitDeclarations(style: string): string[] {
  const out: string[] = [];
  let depth = 0; let quote = ''; let cur = '';
  for (const ch of style) {
    if (quote) { if (ch === quote) quote = ''; cur += ch; continue; }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === '(') depth++;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ';' && depth === 0) { out.push(cur); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur);
  return out.map((d) => d.trim()).filter(Boolean);
}

/** "color: red; -webkit-line-clamp: 2; --gap: 1rem" -> {{ color: 'red', WebkitLineClamp: '2', '--gap': '1rem' }} */
export function styleToObject(style: string): string {
  const parts: string[] = [];
  for (const decl of splitDeclarations(style)) {
    const i = decl.indexOf(':');
    if (i < 1) continue;
    const prop = decl.slice(0, i).trim();
    const value = decl.slice(i + 1).trim();
    if (!value) continue;
    let key: string;
    if (prop.startsWith('--')) key = JSON.stringify(prop);
    else {
      const lower = prop.toLowerCase();
      key = lower.startsWith('-ms-') ? camel(lower.slice(1)) : camel(lower.replace(/^-/, '').replace(/^(webkit|moz|o)-/, (_m, v: string) => `${v[0]!.toUpperCase()}${v.slice(1)}-`));
      if (!/^[A-Za-z_$][\w$]*$/.test(key)) key = JSON.stringify(key);
    }
    parts.push(`${key}: ${JSON.stringify(value)}`);
  }
  return parts.length ? `{{ ${parts.join(', ')} }}` : '{{}}';
}

const needsExpression = (v: string) => /["\\&{}\n\r]/.test(v);
const attrValue = (v: string) => (needsExpression(v) ? `{${JSON.stringify(v)}}` : `"${v}"`);

/** "Pricing plans, two tiers" -> "PricingPlansTwoTiers" */
export function componentName(name: string): string {
  const words = name.normalize('NFKD').replace(/[^\w\s]/g, ' ').split(/[\s_]+/).filter(Boolean);
  const out = words.map((w) => w[0]!.toUpperCase() + w.slice(1)).join('');
  if (!out) return 'Component';
  return /^[A-Za-z]/.test(out) ? out : `Component${out}`;
}

interface Walk { css: string[]; notes: Set<string> }

function attrsOf(node: any, inSvg: boolean, walk: Walk, extra: Record<string, string> = {}): string {
  const tag = String(node.name).toLowerCase();
  const out: string[] = [];
  for (const [rawName, rawValue] of Object.entries<string>(node.attribs ?? {})) {
    const n = rawName.toLowerCase();
    if (/^on[a-z]/.test(n)) { walk.notes.add('Inline event handlers (onclick and the like) were left out. Add React handlers where you need them.'); continue; }
    if (n === 'style') { out.push(`style=${styleToObject(rawValue)}`); continue; }
    if (tag === 'option' && n === 'selected') continue; // moved to the <select> as defaultValue
    let name = attrName(rawName, inSvg);
    if (n === 'checked' && (tag === 'input')) name = 'defaultChecked';
    if (n === 'value' && (tag === 'input' || tag === 'select')) name = 'defaultValue';
    if (BOOLEAN.has(n) && (rawValue === '' || rawValue.toLowerCase() === n)) { out.push(name); continue; }
    out.push(`${name}=${attrValue(rawValue)}`);
  }
  for (const [k, v] of Object.entries(extra)) out.push(`${k}=${attrValue(v)}`);
  return out.length ? ` ${out.join(' ')}` : '';
}

const textOf = (node: any): string => (node.type === 'text' ? node.data : (node.children ?? []).map(textOf).join(''));

/**
 * Text as JSX. Whitespace with a line break is layout only, as JSX itself treats it, except next to words
 * between two siblings, where it still stands for one space.
 */
function textJsx(raw: string, first: boolean, last: boolean): string | null {
  if (!raw.trim()) return /\n/.test(raw) ? null : "{' '}";
  const lead = /^\s+/.exec(raw)?.[0] ?? '';
  const trail = /\s+$/.exec(raw)?.[0] ?? '';
  const keep = (ws: string, edge: boolean) => (ws && !(edge && ws.includes('\n')) ? ' ' : '');
  const text = keep(lead, first) + raw.trim().replace(/\s+/g, ' ') + keep(trail, last);
  return /^\s|\s$|[{}<>]|&[#\w]+;/.test(text) ? `{${JSON.stringify(text)}}` : text;
}

function emit(nodes: any[], depth: number, inSvg: boolean, walk: Walk): string[] {
  const pad = '  '.repeat(depth);
  const lines: string[] = [];
  nodes.forEach((node, i) => {
    if (node.type === 'text') {
      const t = textJsx(node.data, i === 0, i === nodes.length - 1);
      if (t !== null) lines.push(pad + t);
      return;
    }
    if (node.type === 'comment') {
      const c = String(node.data).trim().replace(/\*\//g, '* /');
      if (c) lines.push(`${pad}{/* ${c} */}`);
      return;
    }
    if (node.type === 'script') { walk.notes.add('Scripts were left out. The library never runs them.'); return; }
    if (node.type === 'style') { walk.css.push(textOf(node).trim()); return; }
    if (node.type !== 'tag') return;
    const tag = String(node.name);
    const lower = tag.toLowerCase();
    if (lower === 'link' || lower === 'meta' || lower === 'base') { walk.notes.add('Tags that belong in the page head (link, meta) were left out.'); return; }
    const svg = inSvg || lower === 'svg';
    const extra: Record<string, string> = {};
    let children: any[] = node.children ?? [];
    if (lower === 'select') {
      const picked = (function find(list: any[]): any { for (const c of list) { if (c.type === 'tag' && c.name === 'option' && c.attribs && 'selected' in c.attribs) return c; const deeper = find(c.children ?? []); if (deeper) return deeper; } return null; })(children);
      if (picked && !('value' in (node.attribs ?? {}))) extra.defaultValue = picked.attribs.value ?? textOf(picked).trim();
    }
    if (lower === 'textarea') {
      const v = textOf(node);
      if (v.trim()) extra.defaultValue = v;
      children = [];
    }
    const name = svg ? tag : lower;
    const attrs = attrsOf(node, svg, walk, extra);
    if (VOID.has(lower) || !children.some((c: any) => c.type !== 'text' || c.data.trim() || !/\n/.test(c.data))) {
      lines.push(`${pad}<${name}${attrs} />`);
      return;
    }
    // Short runs of text and inline tags stay on one line, as people write them. On one line JSX keeps
    // spaces as they are, so a lone run of text needs no {" "} wrapping there.
    const only = children.length === 1 && children[0].type === 'text' ? String(children[0].data).replace(/\s+/g, ' ') : null;
    if (only !== null && !/[{}<>]|&[#\w]+;/.test(only)) {
      const line = `${pad}<${name}${attrs}>${only}</${name}>`;
      if (line.length <= 120) { lines.push(line); return; }
    }
    const inner = emit(children, depth + 1, svg && lower !== 'foreignobject', walk);
    const oneLine = `${pad}<${name}${attrs}>${inner.map((l) => l.trim()).join('')}</${name}>`;
    if (inner.length <= 1 && oneLine.length <= 120 && !inner.some((l) => l.trim().startsWith('{/*'))) lines.push(oneLine);
    else lines.push(`${pad}<${name}${attrs}>`, ...inner, `${pad}</${name}>`);
  });
  return lines;
}

export function htmlToReact(html: string, opts: ReactExportOptions): ReactExport {
  const $ = cheerio.load(html, {}, false);
  const walk: Walk = { css: [], notes: new Set() };
  // Whitespace between top-level tags is layout only.
  const roots = (($.root()[0] as any).children as any[]).filter((n) => !(n.type === 'text' && !n.data.trim()));
  const elementRoots = roots.filter((n) => n.type === 'tag' && !['link', 'meta', 'base'].includes(String(n.name).toLowerCase()));
  const textRoots = roots.filter((n) => n.type === 'text' && n.data.trim());
  const single = elementRoots.length === 1 && textRoots.length === 0 && !roots.some((n) => n.type === 'comment');
  const body = emit(roots, single ? 2 : 3, false, walk);
  const name = componentName(opts.name);
  const css = walk.css.filter(Boolean).join('\n\n') || undefined;
  const files = { jsx: `${name}.jsx`, ...(css ? { css: `${name}.css` } : {}) };
  const notes = [...walk.notes];
  const styling = opts.styling ?? (css ? 'css' : 'plain');
  if (styling === 'tailwind') notes.unshift('Uses Tailwind CSS classes. Your project needs Tailwind set up for it to look as shown.');
  if (/placeholder\.svg/.test(html)) notes.push('Pictures point to placeholder.svg. Swap in your own images.');

  const head: string[] = [];
  if (opts.credit) head.push(`// ${opts.credit.replace(/\s+/g, ' ').trim()}`);
  if (css) head.push(`import './${files.css}';`);
  const jsx = [
    ...head,
    ...(head.length ? [''] : []),
    `export default function ${name}() {`,
    '  return (',
    ...(single ? body : ['    <>', ...body, '    </>']),
    '  );',
    '}',
    '',
  ].join('\n');
  return { name, files, jsx, ...(css ? { css: `${css}\n` } : {}), styling, notes };
}
