import postcss from 'postcss';

/** Small CSS helpers shared by the static inspector, token extraction and validation. */

export interface FlatRule {
  selector: string;
  decls: { prop: string; value: string; important: boolean }[];
  media: string | null;
  order: number;
}

export interface ParsedCss {
  rules: FlatRule[];
  mediaQueries: string[];
  keyframes: string[];
  fontFaces: { family: string; src: string }[];
  errors: string[];
}

export function parseCss(css: string): ParsedCss {
  const out: ParsedCss = { rules: [], mediaQueries: [], keyframes: [], fontFaces: [], errors: [] };
  let root: postcss.Root;
  try {
    root = postcss.parse(css);
  } catch (e: any) {
    out.errors.push(`CSS parse error: ${e.reason ?? e.message}`);
    return out;
  }
  let order = 0;
  const visit = (container: postcss.Container, media: string | null) => {
    container.each((node) => {
      if (node.type === 'rule') {
        const decls: FlatRule['decls'] = [];
        node.each((d) => {
          if (d.type === 'decl') decls.push({ prop: d.prop.toLowerCase(), value: d.value.trim(), important: !!d.important });
        });
        out.rules.push({ selector: node.selector, decls, media, order: order++ });
      } else if (node.type === 'atrule') {
        const name = node.name.toLowerCase();
        if (name === 'media') {
          const q = node.params.trim();
          if (!out.mediaQueries.includes(q)) out.mediaQueries.push(q);
          visit(node, media ? `${media} and ${q}` : q);
        } else if (name === 'supports' || name === 'layer') {
          visit(node, media);
        } else if (name.endsWith('keyframes')) {
          out.keyframes.push(node.params.trim());
        } else if (name === 'font-face') {
          let family = '';
          let src = '';
          node.each((d) => {
            if (d.type === 'decl' && d.prop === 'font-family') family = d.value.replace(/["']/g, '').trim();
            if (d.type === 'decl' && d.prop === 'src') src = d.value;
          });
          if (family) out.fontFaces.push({ family, src });
        }
      }
    });
  };
  visit(root, null);
  return out;
}

/** Evaluates a media query for a viewport width. Unknown features evaluate to false. */
export function mediaMatches(query: string | null, width: number): boolean {
  if (!query) return true;
  return query.split(',').some((part) => {
    const p = part.trim().toLowerCase();
    if (!p) return false;
    if (/\bprint\b|\bspeech\b/.test(p) && !/\bnot\b/.test(p)) return false;
    const features = [...p.matchAll(/\(([^)]+)\)/g)].map((m) => m[1].trim());
    if (features.length === 0) return /^(only\s+)?(screen|all)$/.test(p.replace(/\s+and.*/, '').trim()) || p === 'screen' || p === 'all';
    return features.every((f) => {
      const m = f.match(/^(min|max)-width\s*:\s*([\d.]+)(px|em|rem)?$/);
      if (m) {
        const px = Number(m[2]) * (m[3] === 'em' || m[3] === 'rem' ? 16 : 1);
        return m[1] === 'min' ? width >= px : width <= px;
      }
      const range = f.match(/^width\s*(>=|<=|>|<)\s*([\d.]+)(px|em|rem)?$/);
      if (range) {
        const px = Number(range[2]) * (range[3] === 'em' || range[3] === 'rem' ? 16 : 1);
        return range[1] === '>=' ? width >= px : range[1] === '<=' ? width <= px : range[1] === '>' ? width > px : width < px;
      }
      if (/^prefers-color-scheme\s*:\s*light$/.test(f)) return true;
      if (/^hover\s*:\s*hover$|^pointer\s*:\s*fine$/.test(f)) return width >= 1024;
      return false;
    });
  });
}

/** Specificity as [ids, classes/attrs/pseudo-classes, types]. */
export function specificity(selector: string): [number, number, number] {
  let s = selector.replace(/:(not|is|where|has)\(([^)]*)\)/g, (_m, fn, inner) => (fn === 'where' ? '' : ' ' + inner));
  s = s.replace(/::?(before|after|first-line|first-letter|placeholder|selection|marker)/g, ' x');
  const ids = (s.match(/#[\w-]+/g) ?? []).length;
  const cls = (s.match(/\.[\w-]+|\[[^\]]+\]|:[\w-]+(\([^)]*\))?/g) ?? []).length;
  const types = (s.replace(/#[\w-]+|\.[\w-]+|\[[^\]]+\]|:[\w-]+(\([^)]*\))?/g, ' ').match(/(^|[\s>+~])([a-z][\w-]*|\*)/gi) ?? []).filter((t) => !/\*/.test(t)).length;
  return [ids, cls, types];
}

export function compareSpec(a: [number, number, number], b: [number, number, number]): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

/** Splits a selector list, respecting parentheses. */
export function splitSelectors(sel: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of sel) {
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

export const DYNAMIC_PSEUDO = /:(hover|focus|focus-visible|focus-within|active|visited|target|checked|disabled|invalid|placeholder-shown)\b/;
export const PSEUDO_ELEMENT = /::?(before|after|placeholder|selection|marker|first-line|first-letter|-webkit-[\w-]+|-moz-[\w-]+)/;

export const INHERITED = new Set(['color', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-align', 'text-transform', 'visibility', 'cursor', 'word-spacing', 'white-space']);

export function expandShorthand(prop: string, value: string): [string, string][] {
  const parts = splitTopLevel(value);
  if (prop === 'padding' || prop === 'margin') {
    const [t, r = t, b = t, l = r] = parts;
    return [[prop, value], [`${prop}-top`, t], [`${prop}-right`, r], [`${prop}-bottom`, b], [`${prop}-left`, l]];
  }
  if (prop === 'background') {
    const out: [string, string][] = [[prop, value]];
    const colour = parts.find((p) => isColour(p));
    if (colour) out.push(['background-color', colour]);
    if (/gradient\(|url\(/.test(value)) out.push(['background-image', value]);
    return out;
  }
  if (prop === 'border' || /^border-(top|right|bottom|left)$/.test(prop)) {
    const out: [string, string][] = [[prop, value]];
    const colour = parts.find((p) => isColour(p));
    const width = parts.find((p) => /^\d|thin|medium|thick/.test(p));
    if (colour) out.push([`${prop}-color`, colour]);
    if (width) out.push([`${prop}-width`, width]);
    return out;
  }
  if (prop === 'font') {
    const out: [string, string][] = [[prop, value]];
    const m = value.match(/(?:(\d{3}|bold|normal)\s+)?([\d.]+(?:px|rem|em|%))(?:\s*\/\s*([\d.]+\w*))?\s+(.+)$/);
    if (m) {
      if (m[1]) out.push(['font-weight', m[1]]);
      out.push(['font-size', m[2]]);
      if (m[3]) out.push(['line-height', m[3]]);
      out.push(['font-family', m[4]]);
    }
    return out;
  }
  if (prop === 'gap' && parts.length === 2) return [[prop, value], ['row-gap', parts[0]], ['column-gap', parts[1]]];
  return [[prop, value]];
}

export function splitTopLevel(value: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of value.trim()) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (/\s/.test(ch) && depth === 0) {
      if (cur) out.push(cur);
      cur = '';
    } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}

const NAMED = new Set(['black', 'white', 'red', 'green', 'blue', 'gray', 'grey', 'navy', 'maroon', 'olive', 'teal', 'purple', 'orange', 'gold', 'ivory', 'beige', 'silver', 'transparent', 'currentcolor', 'yellow', 'pink', 'brown', 'cream']);
export function isColour(v: string): boolean {
  return /^#[0-9a-f]{3,8}$/i.test(v) || /^(rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|color)\(/i.test(v) || NAMED.has(v.toLowerCase());
}

/** Resolves var(--x, fallback) using a custom-property map. */
export function resolveVars(value: string, vars: Record<string, string>, depth = 0): string {
  if (depth > 8 || !value.includes('var(')) return value;
  return resolveVars(value.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)/g, (_m, name, fallback) => vars[name] ?? (fallback?.trim() ?? '')), vars, depth + 1);
}

/** Converts a CSS length to px where possible (rem/em use 16px). */
export function toPx(v: string | undefined, base = 16): number | undefined {
  if (!v) return undefined;
  const m = v.trim().match(/^(-?[\d.]+)(px|rem|em|pt)?$/);
  if (!m) {
    const clamp = v.match(/clamp\(([^,]+),([^,]+),([^)]+)\)/);
    if (clamp) return toPx(clamp[3].trim(), base) ?? toPx(clamp[1].trim(), base);
    return undefined;
  }
  const n = Number(m[1]);
  if (!m[2] || m[2] === 'px') return n;
  if (m[2] === 'pt') return n * (4 / 3);
  return n * base;
}
