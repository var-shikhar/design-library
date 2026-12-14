import type { SiteFacts } from './facts.ts';
import type { Classification } from './classify.ts';
import type { QualityScores } from './score.ts';
import type { DesignReview } from '../ai/types.ts';

/**
 * The review written without a language model. Every sentence is built from a measurement, so it is
 * plainer than a model's review but never invents anything. It is the default when no AI provider is
 * configured, and the fallback when one fails.
 */

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const human = (slug: string) => slug.replace(/-/g, ' ');

export function heuristicReview(f: SiteFacts, c: Classification, q: QualityScores, title: string): DesignReview {
  const s = f.signals;
  const t = f.tokens;
  const top = c.worlds[0];
  const families = t.typography.families.map((x) => `${x.name} (${x.role ?? 'text'})`);
  const accent = t.colour.find((x) => x.role === 'accent');
  const bg = t.colour.find((x) => x.role === 'background');
  const ink = t.colour.find((x) => x.role === 'text');
  const sections = Object.entries(f.categories).sort((a, b) => b[1] - a[1]).map(([k]) => human(k));
  const observed = f.interactions.observed;
  const hover = observed.filter((i) => i.type === 'hover').length;
  const focus = observed.filter((i) => i.type === 'focus').length;
  const failed = c.accessibility.checks.filter((x) => x.passed === false);

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  for (const k of Object.keys(q.criteria) as (keyof QualityScores['criteria'])[]) {
    const cr = q.criteria[k];
    if (cr.method !== 'measured') continue;
    if (cr.score >= 7) strengths.push(`${k.replace(/_/g, ' ')}: ${cr.evidence[0]}`);
    if (cr.score <= 4) weaknesses.push(`${k.replace(/_/g, ' ')}: ${cr.evidence.slice(-1)[0]}`);
  }
  for (const a of q.anti_patterns) weaknesses.push(`${human(a.slug)}: ${a.evidence}`);
  for (const x of failed) weaknesses.push(`Accessibility: ${x.detail}`);

  const doNotCopy = [
    'Logos, brand marks, photography and illustration from the source site',
    'The exact copy and product names',
  ];
  if (f.fontFaces) doNotCopy.push(`Licensed web fonts (${f.fonts.slice(0, 3).join(', ')}) unless your project holds a licence`);
  for (const a of q.anti_patterns) doNotCopy.push(`The ${human(a.slug)} (${a.evidence.toLowerCase()})`);

  const improvements: string[] = [];
  for (const x of failed) {
    if (x.id === 'body-contrast') improvements.push('Raise body text contrast to at least 4.5:1');
    if (x.id === 'image-alt') improvements.push('Give every meaningful image alt text');
    if (x.id === 'form-labels') improvements.push('Label every form field');
    if (x.id === 'focus-visible') improvements.push('Show a visible focus indicator on every interactive element');
    if (x.id === 'heading-order') improvements.push('Keep heading levels in order');
    if (x.id === 'link-text') improvements.push('Replace vague link text with words that say where the link goes');
  }
  if (q.criteria.craft.score <= 5) improvements.push('Reduce the number of font sizes and spacing values to a small scale');
  if (f.responsive.overflowViewports.length) improvements.push(`Remove sideways scrolling at ${f.responsive.overflowViewports.join(', ')}`);

  const suitable = [
    ...(top ? [`Projects that want a ${human(top.slug)} feel`] : []),
    ...c.page_types.map((p) => `${human(p.slug)} pages`).slice(0, 2),
    ...sections.slice(0, 3).map((x) => `Reference for ${x} sections`),
  ];
  const unsuitable: string[] = [];
  if (s.density === 'airy') unsuitable.push('Data-dense tools and dashboards');
  if (s.density === 'dense') unsuitable.push('Calm, editorial or luxury brands');
  if (s.saturation === 'vivid') unsuitable.push('Conservative professional services');
  if (s.serif && !s.mono) unsuitable.push('Developer tools that expect a technical voice');

  return {
    summary: `${title}: ${plural(f.pages, 'page')} captured with the ${f.engine} engine. ${top ? `Closest design world: ${human(top.slug)} (${Math.round(top.confidence * 100)}% match). ` : ''}${s.density} spacing, ${s.saturation} colour, ${s.serif ? 'serif' : 'sans-serif'} type. Automatic quality estimate ${q.total}/100.`,
    identity: `${families.length ? `Typography leads with ${families[0]}` : 'No web font was identified'}${accent ? ` and an accent of ${accent.value}` : ''}.`,
    design_world: top ? `Closest match is ${human(top.slug)}: ${top.evidence.join('; ')}.` : 'No design world matched clearly; a curator should place it.',
    typography: `${plural(t.typography.families.length, 'family')}: ${families.join(', ') || 'none found'}. ${plural(t.typography.scale.length, 'size')} from ${t.typography.scale[t.typography.scale.length - 1]?.size ?? '?'} to ${t.typography.scale[0]?.size ?? '?'}; weights ${t.typography.weights.join(', ') || 'unknown'}.`,
    colour: `${plural(t.colour.length, 'colour')}, ${s.saturation}${s.dark ? ', on a dark background' : ''}.${bg ? ` Background ${bg.value}` : ''}${ink ? `, text ${ink.value}` : ''}${accent ? `, accent ${accent.value}` : ''}.${s.bodyContrast ? ` Body contrast ${s.bodyContrast.toFixed(2)}:1.` : ''}`,
    spacing: `${plural(t.spacing.length, 'spacing value')}, ${Math.round(s.spacingOnGrid * 100)}% on a 4px grid, up to ${s.maxSpacing}px.`,
    density: `Reads as ${s.density}: about ${Math.round(f.wordCount / Math.max(1, f.segmentCount))} words per section.`,
    composition: sections.length ? `Built from ${plural(f.segmentCount, 'section')}: ${sections.slice(0, 6).join(', ')}.` : 'No sections were detected.',
    grid: t.containers.length || t.grids.length ? `Content width ${t.containers.slice(0, 2).join(', ') || 'not fixed'}${t.grids.length ? `; grid columns ${t.grids.slice(0, 2).join(' | ')}` : ''}.` : 'No container width or CSS grid was found.',
    imagery: f.images.total ? `${plural(f.images.total, 'image')}, ${f.images.withAlt} with alt text.` : 'No images in the captured pages.',
    surfaces: `${t.radii.length ? `Corners ${t.radii.map((r) => r.value).join(', ')}` : 'Square corners'}; ${t.shadows.length ? `${plural(t.shadows.length, 'shadow')}` : 'no shadows'}; ${t.borders.length ? `borders ${t.borders.slice(0, 2).join(', ')}` : 'no borders'}.`,
    navigation: f.navPresent ? `Has a navigation landmark${f.categories['navigation'] ? ` and ${plural(f.categories['navigation'], 'navigation section')}` : ''}.` : 'No navigation landmark was found.',
    responsive: `${plural(f.responsive.mediaQueries, 'media query')}${f.responsive.breakpoints.length ? ` at ${f.responsive.breakpoints.join(', ')}px` : ''}. ${f.responsive.engine === 'browser' ? (f.responsive.overflowViewports.length ? `Scrolls sideways at ${f.responsive.overflowViewports.join(', ')}.` : `No sideways scrolling at ${f.responsive.viewportsMeasured.join(', ')}.`) : 'Not rendered, so layout at each width was not measured.'}`,
    motion: t.motion.durations.length ? `Transitions of ${t.motion.durations.join(', ')}${t.motion.easings.length ? ` with ${t.motion.easings.slice(0, 2).join(', ')}` : ''}. ${plural(hover, 'hover effect')} and ${plural(focus, 'focus state')} observed.` : `No transitions declared. ${plural(hover, 'hover effect')} observed.`,
    principles: [
      s.typeRatio >= 2.5 ? 'Let one large type size carry the hierarchy' : 'Keep type sizes close and let weight carry the hierarchy',
      s.density === 'airy' ? 'Give each section generous vertical space' : s.density === 'dense' ? 'Pack information tightly and keep spacing small' : 'Use a moderate, even spacing rhythm',
      t.colour.length <= 8 ? 'Limit the palette and let one accent do the work' : 'Use colour to separate many kinds of content',
    ],
    strengths,
    weaknesses,
    suitable_uses: suitable.slice(0, 6),
    unsuitable_uses: unsuitable,
    do_not_copy: doNotCopy,
    improvements,
    worlds: c.worlds,
    industries: c.industries,
    disciplines: c.disciplines,
    tags: c.tags,
  };
}
