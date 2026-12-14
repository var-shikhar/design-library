import type { Box, InspectedNode, InteractionEvidence } from '../capture/types.ts';
import { toPx } from '../capture/css.ts';
import { extractTokens, primaryFamily } from './tokens.ts';
import { parseColour, contrastRatio, toHex } from './colour.ts';

/**
 * A concise design breakdown of one component, built only from the capture. It keeps the three
 * kinds of statement apart: what was measured (observed), what was read into it (inferred) and
 * reusable advice for recreating it (recommended). Nothing here is copied text or code.
 */

export interface Breakdown {
  version: 'breakdown/1';
  summary: string;
  observed: {
    typography: { families: string[]; sizes_px: number[]; weights: number[]; scale_ratio: number | null; uppercase_labels: boolean };
    colour: { text: string[]; background: string[]; accent: string[]; min_text_contrast: number | null };
    spacing: { values_px: number[]; on_4px_grid: number };
    layout: { display: string; columns: Record<string, number>; alignment: string; size: Record<string, { w: number; h: number }> };
    surfaces: { radii_px: number[]; shadows: number; borders: string[] };
    content: { headings: number; paragraphs: number; images: number; images_with_alt: number; links: number; buttons: number; fields: number; words: number };
    interactions: { type: string; method: string; detail: string }[];
    responsive: { viewports: string[]; changes: string[] };
  };
  inferred: { category: { slug: string; confidence: number; evidence: string[] }; notes: string[]; interactions: { type: string; detail: string }[] };
  recommended: {
    structure: string[];
    layout_rules: string[];
    measurements: Record<string, string>;
    responsive: string[];
    accessibility: string[];
    avoid: string[];
  };
  limitations: string[];
}

function walk(n: InspectedNode, fn: (x: InspectedNode) => void) {
  fn(n);
  n.children.forEach((c) => walk(c, fn));
}

const uniq = <T,>(a: T[]) => [...new Set(a)];
/** The same behaviour seen on several elements is one fact, not several. */
const dedupe = <T,>(a: T[]) => [...new Map(a.map((x) => [JSON.stringify(x), x])).values()];
const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

/** Columns of a laid-out container: the most children that sit side by side in one row. */
function columnsAt(n: InspectedNode, vp: string): number {
  let best = 1;
  const visit = (x: InspectedNode, depth: number) => {
    if (depth > 3) return;
    const kids = x.children.map((c) => c.boxes?.[vp]).filter((b): b is Box => !!b && b.w > 20 && b.h > 10);
    if (kids.length >= 2) {
      // Boxes share a row when they sit side by side and overlap vertically by at least half the
      // shorter one, so bottom- or centre-aligned columns count as well as top-aligned ones.
      const rows: Box[][] = [];
      for (const b of [...kids].sort((p, q) => p.x - q.x)) {
        const row = rows.find((r) => r.every((o) => (b.x >= o.x + o.w - 2 || o.x >= b.x + b.w - 2)
          && Math.min(b.y + b.h, o.y + o.h) - Math.max(b.y, o.y) >= 0.5 * Math.min(b.h, o.h)));
        if (row) row.push(b); else rows.push([b]);
      }
      best = Math.max(best, ...rows.map((r) => r.length));
    }
    x.children.forEach((c) => visit(c, depth + 1));
  };
  visit(n, 0);
  return best;
}

function unionBox(nodes: InspectedNode[], vp: string): Box | null {
  const bs = nodes.map((n) => n.boxes?.[vp]).filter((b): b is Box => !!b && b.w > 0 && b.h > 0);
  if (!bs.length) return null;
  const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y));
  return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y };
}

export function componentBox(nodes: InspectedNode[], vp: string): Box | null {
  return unionBox(nodes, vp);
}

export function buildBreakdown(input: {
  nodes: InspectedNode[];
  category: string;
  label: string;
  confidence: number;
  evidence: string[];
  interactions: InteractionEvidence[];
  viewports: string[];
  engine: string;
}): Breakdown {
  const { nodes, viewports } = input;
  const root: InspectedNode = nodes.length === 1 ? nodes[0] : { path: 'group', tag: 'div', classes: [], attrs: {}, text: '', styles: {}, children: nodes };
  const tokens = extractTokens(root);
  const sizes = uniq(tokens.typography.scale.map((s) => s.px ?? 0).filter((p) => p > 0)).sort((a, b) => b - a);
  const families = tokens.typography.families.map((f) => primaryFamily(f.stack)).filter(Boolean);
  const textColours = tokens.colour.filter((c) => c.role === 'text' || c.role === 'text-muted').map((c) => c.value);
  const bgColours = tokens.colour.filter((c) => c.role === 'background' || c.role === 'surface' || c.role === 'surface-inverse').map((c) => c.value);
  const accent = tokens.colour.filter((c) => c.role === 'accent' || c.role === 'accent-secondary').map((c) => c.value);
  const spacing = uniq(tokens.spacing.map((s) => s.px ?? 0).filter((p) => p > 0)).sort((a, b) => a - b);

  // Contrast: every text node against the nearest declared background above it.
  let minContrast: number | null = null;
  const checkContrast = (n: InspectedNode, bg: string | undefined) => {
    const ownBg = n.styles['background-color'];
    const b = ownBg && parseColour(ownBg)?.a ? ownBg : bg;
    if (n.text && n.children.length === 0 && n.styles.color && b) {
      const c1 = parseColour(n.styles.color), c2 = parseColour(b);
      if (c1 && c2) { const r = contrastRatio(c1, c2); minContrast = minContrast === null ? r : Math.min(minContrast, r); }
    }
    n.children.forEach((c) => checkContrast(c, b));
  };
  nodes.forEach((n) => checkContrast(n, n.styles['background-color']));

  const content = { headings: 0, paragraphs: 0, images: 0, images_with_alt: 0, links: 0, buttons: 0, fields: 0, words: 0 };
  let uppercase = false;
  const borders: string[] = [];
  let shadows = 0;
  for (const n of nodes) walk(n, (x) => {
    if (/^h[1-6]$/.test(x.tag)) content.headings++;
    if (x.tag === 'p') content.paragraphs++;
    if (x.tag === 'img' || x.tag === 'svg' && x.attrs['aria-label']) { content.images++; if (x.attrs.alt) content.images_with_alt++; }
    if (x.tag === 'a') content.links++;
    if (x.tag === 'button' || x.attrs.role === 'button') content.buttons++;
    if (['input', 'select', 'textarea'].includes(x.tag)) content.fields++;
    if (x.styles['text-transform'] === 'uppercase') uppercase = true;
    if (x.styles['box-shadow'] && x.styles['box-shadow'] !== 'none') shadows++;
    const bw = x.styles['border-top-width'] ?? x.styles['border-width'];
    if (bw && toPx(bw) && x.styles['border-top-style'] !== 'none') borders.push(`${bw} ${x.styles['border-top-style'] ?? 'solid'}`);
  });
  content.words = nodes.reduce((a, n) => a + (n.text.match(/\S+/g)?.length ?? 0), 0);

  const columns: Record<string, number> = {};
  const size: Record<string, { w: number; h: number }> = {};
  for (const vp of viewports) {
    const b = unionBox(nodes, vp);
    if (!b) continue;
    size[vp] = { w: Math.round(b.w), h: Math.round(b.h) };
    columns[vp] = Math.max(...nodes.map((n) => columnsAt(n, vp)));
  }
  const top = nodes[0].styles;
  const display = top.display === 'grid' ? 'grid' : top.display === 'flex' || top.display === 'inline-flex' ? 'flex' : nodes.some((n) => n.children.some((c) => c.styles.display === 'grid')) ? 'grid (inner)' : nodes.some((n) => n.children.some((c) => /flex/.test(c.styles.display ?? ''))) ? 'flex (inner)' : top.display ?? 'block';
  const alignment = top['text-align'] === 'center' || nodes.some((n) => n.children.some((c) => c.styles['text-align'] === 'center')) ? 'centred' : top['text-align'] === 'right' ? 'right' : 'left';

  const responsiveChanges: string[] = [];
  const measured = Object.keys(columns);
  if (measured.length >= 2) {
    const first = measured[0];
    for (const vp of measured.slice(1)) {
      if (columns[vp] !== columns[first]) responsiveChanges.push(`${columns[first]} column(s) at ${first} become ${columns[vp]} at ${vp}`);
    }
  }
  for (const n of nodes) walk(n, (x) => {
    for (const [vp, diff] of Object.entries(x.responsive ?? {})) {
      for (const prop of ['font-size', 'display', 'flex-direction', 'grid-template-columns']) {
        if (diff[prop] && responsiveChanges.length < 8) {
          const line = `${x.tag} ${prop} changes to ${diff[prop]} at ${vp}`;
          if (!responsiveChanges.includes(line)) responsiveChanges.push(line);
        }
      }
    }
  });

  const observedInteractions = input.interactions.filter((i) => i.level === 'observed' || i.level === 'supplied');
  const inferredInteractions = input.interactions.filter((i) => i.level === 'inferred');
  const ratio = sizes.length >= 2 ? round(sizes[0] / sizes[sizes.length - 1]) : null;
  const radii = uniq(tokens.radii.map((r) => r.px ?? 0)).sort((a, b) => a - b);

  // Recommended: reusable advice phrased as rules, derived from what was measured.
  const rec: Breakdown['recommended'] = { structure: [], layout_rules: [], measurements: {}, responsive: [], accessibility: [], avoid: [] };
  const parts = [content.headings && `${content.headings} heading(s)`, content.paragraphs && `${content.paragraphs} paragraph(s)`, content.images && `${content.images} image(s)`,
    content.buttons && `${content.buttons} button(s)`, content.fields && `${content.fields} form field(s)`, content.links && `${content.links} link(s)`].filter(Boolean);
  if (parts.length) rec.structure.push(`Contains ${parts.join(', ')}.`);
  if (display.startsWith('grid') || display.startsWith('flex')) rec.structure.push(`Laid out with ${display}.`);
  const desk = columns.desktop ?? columns[measured[0]];
  if (desk && desk > 1) rec.layout_rules.push(`Use ${desk} columns at desktop width.`);
  if (alignment === 'centred') rec.layout_rules.push('Centre the content on the horizontal axis.');
  if (spacing.length) rec.layout_rules.push(`Keep spacing to the observed steps (${spacing.slice(0, 6).join(', ')}px)${tokens.spacing.length && spacing.every((p) => p % 4 === 0) ? ', all on a 4px grid' : ''}.`);
  if (sizes.length) rec.measurements['largest_type'] = `${sizes[0]}px`;
  if (sizes.length >= 2) rec.measurements['body_type'] = `${sizes[sizes.length - 1]}px`;
  if (ratio) rec.measurements['type_scale_ratio'] = `${ratio}:1 between largest and smallest text`;
  if (size.desktop) rec.measurements['desktop_size'] = `${size.desktop.w} × ${size.desktop.h}px`;
  if (tokens.containers.length) rec.measurements['container'] = tokens.containers[0];
  if (radii.length) rec.measurements['corner_radius'] = radii.map((r) => `${r}px`).join(', ');
  rec.responsive.push(...responsiveChanges.slice(0, 4).map((c) => `Observed: ${c}.`));
  if (!measured.length) rec.responsive.push('Responsive behaviour was not measured (no browser capture).');
  else if (!responsiveChanges.length && measured.length > 1) rec.responsive.push('The layout keeps the same column count at every measured width.');
  if (minContrast !== null && minContrast < 4.5) rec.accessibility.push(`Raise text contrast: the lowest measured pair is ${round(minContrast, 1)}:1 (WCAG AA needs 4.5:1 for body text).`);
  if (content.images > content.images_with_alt) rec.accessibility.push(`${content.images - content.images_with_alt} image(s) have no alt text; describe meaningful images.`);
  if (content.fields) rec.accessibility.push('Give every field a visible label tied to it.');
  if (content.buttons || content.links) rec.accessibility.push('Keep a visible focus style on every link and button.');
  if (shadows > 2) rec.avoid.push('Stacking many shadows; the reference uses them sparingly elsewhere.');
  if (sizes.length > 6) rec.avoid.push(`Adding more type sizes: ${sizes.length} are already in use here.`);
  rec.avoid.push('Copying the original text, images, logos or fonts; recreate the structure with your own content.');

  const notes: string[] = [];
  if (input.confidence < 0.6) notes.push('The boundary of this component was detected with low confidence; a curator should check it.');
  if (input.engine !== 'browser') notes.push('Captured without a browser, so sizes, columns and screenshots are not available.');

  const summary = [
    `${input.label} (${input.category})`,
    families.length ? `set in ${families.slice(0, 2).join(' and ')}` : null,
    desk && desk > 1 ? `${desk}-column ${display.replace(/ \(inner\)/, '')} layout` : `${display.replace(/ \(inner\)/, '')} layout`,
    alignment === 'centred' ? 'centred' : null,
    content.images ? `${content.images} image(s)` : null,
    observedInteractions.length ? `${uniq(observedInteractions.map((i) => i.type)).join(', ')} behaviour observed` : null,
  ].filter(Boolean).join(', ') + '.';

  return {
    version: 'breakdown/1',
    summary,
    observed: {
      typography: { families: uniq(families), sizes_px: sizes, weights: tokens.typography.weights, scale_ratio: ratio, uppercase_labels: uppercase },
      colour: { text: uniq(textColours.map((c) => { const p = parseColour(c); return p ? toHex(p) : c; })), background: uniq(bgColours), accent: uniq(accent), min_text_contrast: minContrast === null ? null : round(minContrast, 2) },
      spacing: { values_px: spacing, on_4px_grid: spacing.length ? round(spacing.filter((p) => p % 4 === 0).length / spacing.length) : 1 },
      layout: { display, columns, alignment, size },
      surfaces: { radii_px: radii, shadows, borders: uniq(borders).slice(0, 4) },
      content,
      interactions: dedupe(observedInteractions.map((i) => ({ type: i.type, method: i.method, detail: i.detail.slice(0, 200) }))),
      responsive: { viewports: measured, changes: responsiveChanges },
    },
    inferred: {
      category: { slug: input.category, confidence: round(input.confidence), evidence: input.evidence.slice(0, 6) },
      notes,
      interactions: dedupe(inferredInteractions.map((i) => ({ type: i.type, detail: i.detail.slice(0, 200) }))),
    },
    recommended: rec,
    limitations: input.engine !== 'browser' ? ['No screenshots or measured layout: captured with the static engine.'] : [],
  };
}
