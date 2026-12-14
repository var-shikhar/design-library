import type { InspectedNode } from '../capture/types.ts';
import { toPx, splitTopLevel } from '../capture/css.ts';
import type { TokenSet } from '../domain/schemas.ts';
import { parseColour, toHex, isNeutral, deltaE, hsl, luminance, contrastRatio, type Rgb } from './colour.ts';

/**
 * Design token extraction from resolved styles. Every value comes from the inspected
 * page (observed); roles such as "accent" or "body" are inferred from usage counts.
 */

function walk(n: InspectedNode, fn: (x: InspectedNode) => void) {
  fn(n);
  n.children.forEach((c) => walk(c, fn));
}
function bump(m: Map<string, number>, k: string | undefined, by = 1) {
  if (!k) return;
  m.set(k, (m.get(k) ?? 0) + by);
}
const sorted = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]);

export function primaryFamily(stack: string): string {
  return stack.split(',')[0].replace(/["']/g, '').trim();
}

export function extractTokens(root: InspectedNode, extra: { mediaQueries?: string[]; customProperties?: Record<string, string> } = {}): TokenSet {
  const text = new Map<string, number>(), bg = new Map<string, number>(), border = new Map<string, number>();
  const families = new Map<string, number>(), weights = new Map<string, number>(), sizes = new Map<string, number>();
  const lineHeights = new Map<string, number>(), tracking = new Map<string, number>(), spacing = new Map<string, number>();
  const radii = new Map<string, number>(), shadows = new Map<string, number>(), containers = new Map<string, number>();
  const grids = new Map<string, number>(), borders = new Map<string, number>(), durations = new Map<string, number>();
  const easings = new Map<string, number>(), zs = new Map<string, number>();
  const headingFamilies = new Map<string, number>();

  walk(root, (n) => {
    const s = n.styles;
    const textChars = n.children.length === 0 ? n.text.length : 0;
    const c = parseColour(s.color);
    if (c && c.a > 0 && textChars) bump(text, toHex(c), Math.max(1, Math.round(textChars / 40)));
    const b = parseColour(s['background-color']);
    if (b && b.a > 0.1) bump(bg, toHex(b), 3);
    for (const k of ['border-color', 'border-top-color', 'border-bottom-color']) {
      const bc = parseColour(s[k]);
      if (bc && bc.a > 0) bump(border, toHex(bc));
    }
    if (s['font-family'] && textChars) {
      bump(families, s['font-family'], textChars);
      if (/^h[1-3]$/.test(n.tag)) bump(headingFamilies, s['font-family'], 1);
    }
    if (s['font-weight'] && textChars) bump(weights, s['font-weight'] === 'bold' ? '700' : s['font-weight'] === 'normal' ? '400' : s['font-weight']);
    if (s['font-size'] && textChars) bump(sizes, s['font-size']);
    if (s['line-height'] && textChars) bump(lineHeights, s['line-height']);
    if (s['letter-spacing'] && s['letter-spacing'] !== 'normal' && textChars) bump(tracking, s['letter-spacing']);
    for (const k of ['padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'margin-top', 'margin-bottom', 'gap', 'row-gap', 'column-gap']) {
      const v = s[k];
      if (!v) continue;
      for (const part of splitTopLevel(v)) {
        const px = toPx(part);
        if (px && px > 0 && px <= 256) bump(spacing, `${Math.round(px)}px`);
      }
    }
    if (s['border-radius'] && s['border-radius'] !== '0') bump(radii, s['border-radius']);
    if (s['box-shadow'] && s['box-shadow'] !== 'none') bump(shadows, s['box-shadow']);
    if (s['max-width'] && /px|rem|ch/.test(s['max-width'])) bump(containers, s['max-width']);
    if (s['grid-template-columns']) bump(grids, s['grid-template-columns']);
    for (const k of ['border', 'border-top', 'border-bottom']) if (s[k] && !/^(0|none)/.test(s[k])) bump(borders, s[k]);
    for (const src of [s.transition, s.animation]) {
      if (!src || src === 'none') continue;
      for (const m of src.matchAll(/(\d*\.?\d+)(ms|s)\b/g)) bump(durations, m[2] === 's' ? `${Math.round(Number(m[1]) * 1000)}ms` : `${m[1]}ms`);
      for (const m of src.matchAll(/(cubic-bezier\([^)]+\)|ease-in-out|ease-in|ease-out|ease|linear|steps\([^)]+\))/g)) bump(easings, m[1]);
    }
    if (s['z-index'] && /^-?\d+$/.test(s['z-index'])) bump(zs, s['z-index']);
  });

  // Colour roles. Merge near-identical colours (deltaE < 3).
  const merged: { hex: string; rgb: Rgb; count: number; uses: Set<string> }[] = [];
  const add = (hex: string, count: number, use: string) => {
    const rgb = parseColour(hex)!;
    const near = merged.find((m) => deltaE(m.rgb, rgb) < 3);
    if (near) {
      near.count += count;
      near.uses.add(use);
    } else merged.push({ hex, rgb, count, uses: new Set([use]) });
  };
  for (const [h, n] of text) add(h, n, 'text');
  for (const [h, n] of bg) add(h, n, 'background');
  for (const [h, n] of border) add(h, n, 'border');
  merged.sort((a, b) => b.count - a.count);
  const background = merged.filter((m) => m.uses.has('background')).sort((a, b) => b.count - a.count)[0];
  const ink = merged.filter((m) => m.uses.has('text')).sort((a, b) => b.count - a.count)[0];
  const accents = merged.filter((m) => !isNeutral(m.rgb) && m !== ink && m !== background);
  const colour: TokenSet['colour'] = merged.slice(0, 14).map((m, i) => {
    let role = m === background ? 'background' : m === ink ? 'text' : accents[0] === m ? 'accent' : isNeutral(m.rgb) ? (m.uses.has('border') ? 'border' : m.uses.has('text') ? 'text-muted' : 'surface') : 'accent-secondary';
    if (role === 'surface' && luminance(m.rgb) < 0.2 && m.uses.has('background')) role = 'surface-inverse';
    return { name: `colour-${role}${merged.slice(0, i).some((x) => x !== m && roleOf(x) === role) ? '-' + (i + 1) : ''}`, value: m.hex, role, count: m.count };
    function roleOf(_x: unknown) { return ''; }
  });
  // Unique names
  const used = new Set<string>();
  for (const c of colour) {
    let name = c.name;
    let k = 2;
    while (used.has(name)) name = `${c.name}-${k++}`;
    used.add(name);
    c.name = name;
  }

  const fam = sorted(families);
  const headingFam = sorted(headingFamilies)[0]?.[0];
  const familiesOut = fam.slice(0, 4).map(([stack, n], i) => ({
    name: primaryFamily(stack), stack, count: n,
    role: stack === headingFam && i !== 0 ? 'display' : i === 0 ? (stack === headingFam ? 'display-and-text' : 'text') : stack === headingFam ? 'display' : /mono/i.test(stack) ? 'mono' : 'secondary',
  }));

  const sizePx = sorted(sizes).map(([v]) => ({ v, px: toPx(v) })).filter((x) => x.px).sort((a, b) => (a.px! - b.px!));
  const uniqueSizes: { v: string; px: number }[] = [];
  for (const s of sizePx) if (!uniqueSizes.some((u) => Math.abs(u.px - s.px!) < 0.5)) uniqueSizes.push({ v: s.v, px: s.px! });
  const scaleNames = ['xs', 'sm', 'base', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl', '7xl'];
  const baseIdx = Math.max(0, uniqueSizes.findIndex((u) => u.px >= 15 && u.px <= 18));
  const scale = uniqueSizes.slice(0, 12).map((u, i) => ({ name: `font-${scaleNames[Math.max(0, Math.min(scaleNames.length - 1, 2 + (i - baseIdx)))]}`, size: u.v, px: u.px }));
  const seenNames = new Set<string>();
  for (const s of scale) {
    let n = s.name, k = 2;
    while (seenNames.has(n)) n = `${s.name}-${k++}`;
    seenNames.add(n);
    s.name = n;
  }

  const spacingOut = sorted(spacing).slice(0, 12).map(([v]) => ({ v, px: toPx(v)! })).sort((a, b) => a.px - b.px).map((x, i) => ({ name: `space-${i + 1}`, value: x.v, px: x.px }));
  const radiiOut = sorted(radii).slice(0, 6).map(([v], i) => ({ name: `radius-${i + 1}`, value: v, px: toPx(splitTopLevel(v)[0]) }));
  const breakpoints = (extra.mediaQueries ?? []).filter((q) => /width/.test(q)).slice(0, 8).map((q) => {
    const m = q.match(/(\d+)(px|em|rem)?/);
    const px = m ? Number(m[1]) * (m[2] === 'em' || m[2] === 'rem' ? 16 : 1) : undefined;
    return { name: px ? `bp-${px}` : 'bp', query: q, px };
  });

  return {
    colour,
    typography: {
      families: familiesOut,
      weights: sorted(weights).map(([w]) => Number(w)).filter((w) => !Number.isNaN(w)).sort((a, b) => a - b),
      scale,
      line_heights: sorted(lineHeights).slice(0, 6).map(([v]) => v),
      letter_spacing: sorted(tracking).slice(0, 6).map(([v]) => v),
    },
    spacing: spacingOut,
    containers: sorted(containers).slice(0, 5).map(([v]) => v),
    grids: sorted(grids).slice(0, 6).map(([v]) => v),
    borders: sorted(borders).slice(0, 6).map(([v]) => v),
    radii: radiiOut,
    shadows: sorted(shadows).slice(0, 4).map(([v]) => v),
    motion: { durations: sorted(durations).slice(0, 5).map(([v]) => v), easings: sorted(easings).slice(0, 4).map(([v]) => v) },
    breakpoints,
    z_index: sorted(zs).map(([v]) => Number(v)).sort((a, b) => a - b),
  };
}

/** Derived signals used by classification and scoring. */
export function tokenSignals(t: TokenSet) {
  const rgbs = t.colour.map((c) => parseColour(c.value)!).filter(Boolean);
  const chromatic = rgbs.filter((c) => !isNeutral(c));
  const avgSat = chromatic.length ? chromatic.reduce((a, c) => a + hsl(c).s, 0) / chromatic.length : 0;
  const radiusPx = t.radii.map((r) => r.px ?? 0);
  const maxRadius = radiusPx.length ? Math.max(...radiusPx) : 0;
  const spacingPx = t.spacing.map((s) => s.px ?? 0).filter(Boolean);
  const onGrid = spacingPx.length ? spacingPx.filter((p) => p % 4 === 0).length / spacingPx.length : 1;
  const sizes = t.typography.scale.map((s) => s.px ?? 0).filter(Boolean);
  const bg = t.colour.find((c) => c.role === 'background');
  const ink = t.colour.find((c) => c.role === 'text');
  const contrast = bg && ink ? contrastRatio(parseColour(bg.value)!, parseColour(ink.value)!) : undefined;
  const gradients = 0;
  return {
    families: t.typography.families.map((f) => f.stack.toLowerCase()),
    serif: t.typography.families.some((f) => /serif/i.test(f.stack) && !/sans-serif/i.test(f.stack.split(',').slice(-1)[0] ?? '')),
    mono: t.typography.families.some((f) => /mono|courier/i.test(f.stack)),
    chromaticCount: chromatic.length,
    saturation: avgSat > 0.55 ? 'vivid' : avgSat > 0.25 ? 'balanced' : 'muted',
    radius: maxRadius >= 16 ? 'large' : maxRadius >= 8 ? 'medium' : maxRadius > 0 ? 'small' : 'none',
    spacingOnGrid: onGrid,
    maxSpacing: spacingPx.length ? Math.max(...spacingPx) : 0,
    typeRatio: sizes.length >= 2 ? Math.max(...sizes) / Math.min(...sizes) : 1,
    sizeCount: sizes.length,
    bodyContrast: contrast,
    shadows: t.shadows.length,
    gradients,
    dark: bg ? luminance(parseColour(bg.value)!) < 0.2 : false,
  };
}

export interface TokenCompatibility {
  score: number; // 0..100
  checks: { id: string; passed: boolean; severity: 'info' | 'warning' | 'error'; detail: string }[];
}

/** Compares two token sets: can components built on them sit on one page? */
export function compareTokens(a: TokenSet, b: TokenSet): TokenCompatibility {
  const checks: TokenCompatibility['checks'] = [];
  const fa = new Set(a.typography.families.map((f) => f.name.toLowerCase()));
  const fb = b.typography.families.map((f) => f.name.toLowerCase());
  const sharedFamilies = fb.filter((f) => fa.has(f)).length;
  const sa = tokenSignals(a), sb = tokenSignals(b);
  checks.push({ id: 'typography.families', passed: sharedFamilies > 0 || (sa.serif === sb.serif), severity: 'warning', detail: sharedFamilies ? `${sharedFamilies} shared font families` : sa.serif === sb.serif ? 'Different families of the same kind (both serif or both sans); map to one set' : 'One uses serif display type and the other does not' });
  const bgA = a.colour.find((c) => c.role === 'background'), bgB = b.colour.find((c) => c.role === 'background');
  const bgDist = bgA && bgB ? deltaE(parseColour(bgA.value)!, parseColour(bgB.value)!) : 0;
  checks.push({ id: 'colour.background', passed: bgDist < 15, severity: bgDist > 40 ? 'error' : 'warning', detail: bgA && bgB ? `Background colours differ by ΔE ${bgDist.toFixed(1)} (${bgA.value} vs ${bgB.value})` : 'One side declares no background colour' });
  checks.push({ id: 'colour.mode', passed: sa.dark === sb.dark, severity: 'error', detail: sa.dark === sb.dark ? 'Same light/dark mode' : 'One is dark and the other light' });
  checks.push({ id: 'colour.saturation', passed: sa.saturation === sb.saturation || [sa.saturation, sb.saturation].includes('balanced'), severity: 'warning', detail: `Accent saturation: ${sa.saturation} vs ${sb.saturation}` });
  checks.push({ id: 'shape.radius', passed: sa.radius === sb.radius || Math.abs(['none', 'small', 'medium', 'large'].indexOf(sa.radius) - ['none', 'small', 'medium', 'large'].indexOf(sb.radius)) <= 1, severity: 'warning', detail: `Corner radius: ${sa.radius} vs ${sb.radius}` });
  checks.push({ id: 'spacing.grid', passed: Math.abs(sa.spacingOnGrid - sb.spacingOnGrid) < 0.3, severity: 'info', detail: `Share of spacing on a 4px grid: ${(sa.spacingOnGrid * 100).toFixed(0)}% vs ${(sb.spacingOnGrid * 100).toFixed(0)}%` });
  checks.push({ id: 'surface.shadows', passed: (sa.shadows === 0) === (sb.shadows === 0), severity: 'info', detail: `Shadow styles: ${sa.shadows} vs ${sb.shadows}` });
  const weights = { error: 30, warning: 12, info: 4 };
  const penalty = checks.filter((c) => !c.passed).reduce((s, c) => s + weights[c.severity], 0);
  return { score: Math.max(0, 100 - penalty), checks };
}

/** Builds CSS custom properties from a token set: the variables components depend on. */
export function tokensToCss(t: TokenSet, selector = ':root'): string {
  const lines: string[] = [];
  for (const c of t.colour) lines.push(`  --${c.name}: ${c.value};`);
  for (const f of t.typography.families) lines.push(`  --font-${f.role ?? 'text'}: ${f.stack};`);
  for (const s of t.typography.scale) lines.push(`  --${s.name}: ${s.size};`);
  for (const s of t.spacing) lines.push(`  --${s.name}: ${s.value};`);
  for (const r of t.radii) lines.push(`  --${r.name}: ${r.value};`);
  t.motion.durations.forEach((d, i) => lines.push(`  --duration-${i + 1}: ${d};`));
  t.motion.easings.forEach((e, i) => lines.push(`  --ease-${i + 1}: ${e};`));
  return `${selector} {\n${lines.join('\n')}\n}`;
}
