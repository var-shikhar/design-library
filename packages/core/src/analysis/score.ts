import type { SiteFacts } from './facts.ts';
import type { Classification } from './classify.ts';

/**
 * Quality scoring. Six criteria, each 0 to 10 with the evidence behind it, combined with weights that can
 * be set per artifact type. The numbers are measured estimates for triage: they order the review queue,
 * they never approve anything. Visual quality and originality need human judgement, so their confidence
 * is low unless a reviewer or a model has looked at the screenshots.
 */

export const CRITERIA = ['visual_quality', 'originality', 'craft', 'usability', 'responsive', 'reusability'] as const;
export type Criterion = typeof CRITERIA[number];
export type Weights = Record<Criterion, number>;

export const DEFAULT_WEIGHTS: Record<string, Weights> = {
  reference: { visual_quality: 25, originality: 20, craft: 20, usability: 15, responsive: 10, reusability: 10 },
  component: { visual_quality: 20, originality: 10, craft: 25, usability: 20, responsive: 15, reusability: 10 },
  pattern: { visual_quality: 15, originality: 15, craft: 15, usability: 25, responsive: 10, reusability: 20 },
};

export interface CriterionScore { score: number; confidence: number; evidence: string[]; method: 'measured' | 'estimated' }
export interface QualityScores {
  artifact_type: string;
  weights: Weights;
  criteria: Record<Criterion, CriterionScore>;
  total: number;              // 0..100
  anti_patterns: { slug: string; evidence: string }[];
  note: string;
}

const clamp = (x: number) => Math.max(0, Math.min(10, Math.round(x * 10) / 10));

/** Signals of generic, template-like or overdone work, named after the anti-pattern taxonomy. */
export function antiPatterns(f: SiteFacts): { slug: string; evidence: string }[] {
  const out: { slug: string; evidence: string }[] = [];
  const cards = f.repeatedGroups.filter((g) => g.size >= 3).length;
  if (f.gradients >= 4) out.push({ slug: 'excessive-gradients', evidence: `${f.gradients} elements use gradient backgrounds` });
  if (f.pills >= 8) out.push({ slug: 'unnecessary-pills-and-badges', evidence: `${f.pills} pill-shaped labels` });
  if (cards >= 5) out.push({ slug: 'excessive-cards', evidence: `${cards} groups of repeated cards` });
  const generic = ['hero', 'feature-section', 'pricing', 'testimonials', 'call-to-action'].filter((c) => f.categories[c]).length;
  const genericFont = f.fonts.length > 0 && f.fonts.every((x) => /^(inter|roboto|open sans|poppins|system-ui|-apple-system|arial|helvetica)$/i.test(x));
  if (generic >= 4 && genericFont && f.gradients >= 2) out.push({ slug: 'generic-ai-layouts', evidence: 'Hero, features, pricing, testimonials and call to action in a stock order, default sans and gradients' });
  if (f.tokens.typography.scale.length >= 10) out.push({ slug: 'poor-typography-hierarchy', evidence: `${f.tokens.typography.scale.length} different font sizes` });
  if (f.signals.spacingOnGrid < 0.6 && f.tokens.spacing.length >= 6) out.push({ slug: 'inconsistent-spacing', evidence: `Only ${Math.round(f.signals.spacingOnGrid * 100)}% of spacing values sit on a 4px grid` });
  const anim = f.interactions.observed.filter((i) => i.type === 'animation' && !/reduced-motion/.test(i.detail)).length;
  if (anim >= 6) out.push({ slug: 'excessive-animation', evidence: `${anim} animations observed` });
  if (f.responsive.overflowViewports.includes('mobile')) out.push({ slug: 'poor-mobile-layouts', evidence: 'The page scrolls sideways at mobile width' });
  return out;
}

export function scoreReference(f: SiteFacts, c: Classification, opts: { artifactType?: string; weights?: Partial<Weights> } = {}): QualityScores {
  const type = opts.artifactType ?? 'reference';
  const weights = normalise({ ...(DEFAULT_WEIGHTS[type] ?? DEFAULT_WEIGHTS.reference), ...(opts.weights ?? {}) });
  const ap = antiPatterns(f);
  const s = f.signals;
  const colours = f.tokens.colour.length;
  const sizes = f.tokens.typography.scale.length;

  // Visual quality: hierarchy, restraint and contrast are measurable; taste is not.
  const vq: string[] = [];
  let v = 5;
  if (s.typeRatio >= 2.5) { v += 1.5; vq.push(`Clear type hierarchy (largest size ${s.typeRatio.toFixed(1)}× the smallest)`); } else vq.push(`Flat type hierarchy (${s.typeRatio.toFixed(1)}× range)`);
  if (colours > 0 && colours <= 8) { v += 1; vq.push(`Restrained palette of ${colours} colours`); } else if (colours > 14) { v -= 1; vq.push(`${colours} colours in use`); }
  if (s.bodyContrast !== undefined && s.bodyContrast >= 7) { v += 1; vq.push(`Strong body contrast ${s.bodyContrast.toFixed(1)}:1`); }
  if (f.fontFaces > 0) { v += 0.5; vq.push('Uses its own web fonts'); }
  v -= ap.filter((a) => ['excessive-gradients', 'excessive-cards', 'unnecessary-pills-and-badges'].includes(a.slug)).length;

  // Originality: only negative evidence is measurable (stock patterns, default fonts).
  const og: string[] = [];
  let o = 6;
  const generic = ap.find((a) => a.slug === 'generic-ai-layouts');
  if (generic) { o -= 3; og.push(generic.evidence); }
  const defaultFonts = f.fonts.length > 0 && f.fonts.every((x) => /^(inter|roboto|open sans|arial|helvetica|system-ui|-apple-system)$/i.test(x));
  if (defaultFonts) { o -= 1; og.push(`Only common default typefaces (${f.fonts.join(', ')})`); } else if (f.fonts.length) { o += 1; og.push(`Distinct typefaces: ${f.fonts.slice(0, 3).join(', ')}`); }
  if (c.worlds[0] && c.worlds[0].confidence >= 0.6) { o += 1; og.push(`Strong, consistent design world (${c.worlds[0].slug})`); }
  if (!og.length) og.push('No measurable signal either way; needs a reviewer');

  // Craft and consistency: systematic tokens.
  const cr: string[] = [];
  let k = 5;
  k += (s.spacingOnGrid - 0.6) * 5; cr.push(`${Math.round(s.spacingOnGrid * 100)}% of spacing on a 4px grid`);
  if (sizes && sizes <= 7) { k += 1.5; cr.push(`Compact type scale of ${sizes} sizes`); } else if (sizes > 10) { k -= 1.5; cr.push(`${sizes} font sizes`); }
  if (f.tokens.radii.length <= 3) { k += 0.5; cr.push(`${f.tokens.radii.length} corner radius value${f.tokens.radii.length === 1 ? '' : 's'}`); } else { k -= 0.5; cr.push(`${f.tokens.radii.length} different corner radii`); }
  if (f.customProperties >= 8) { k += 1; cr.push(`${f.customProperties} CSS custom properties suggest a token system`); }
  if (f.fonts.length > 3) { k -= 1; cr.push(`${f.fonts.length} typefaces`); }

  // Usability and functionality: accessibility checks and navigation.
  const us: string[] = [];
  let u = c.accessibility.score / 10;
  us.push(`Accessibility checks: ${c.accessibility.score}% of measurable checks pass`);
  if (f.navPresent) us.push('Has navigation'); else { u -= 1; us.push('No navigation landmark found'); }
  const failed = c.accessibility.checks.filter((x) => x.passed === false).map((x) => x.id);
  if (failed.length) us.push(`Failed: ${failed.join(', ')}`);

  // Responsive implementation.
  const rs: string[] = [];
  const r = f.responsive;
  let rp = 3;
  if (r.mediaQueries) { rp += Math.min(3, r.mediaQueries / 2); rs.push(`${r.mediaQueries} media queries, breakpoints ${r.breakpoints.join(', ') || 'none parsed'}`); } else rs.push('No media queries found');
  if (r.nodesWithResponsiveStyles) { rp += 2; rs.push(`${r.nodesWithResponsiveStyles} elements restyle at smaller widths`); }
  if (r.overflowViewports.length) { rp -= 3; rs.push(`Sideways scrolling at ${r.overflowViewports.join(', ')}`); } else if (r.engine === 'browser') { rp += 2; rs.push(`No sideways scrolling at ${r.viewportsMeasured.join(', ')}`); }
  if (r.engine !== 'browser') rs.push('Layout was not rendered, so overflow was not measured');

  // Reusability: clear, well-detected sections and tokens that travel.
  const ru: string[] = [];
  let re = 4;
  const confident = f.segmentCount - f.lowConfidenceSegments;
  re += Math.min(3, confident / 3); ru.push(`${confident} of ${f.segmentCount} sections detected with good confidence`);
  if (f.customProperties) { re += 1.5; ru.push('Values exposed as CSS custom properties'); }
  if (Object.keys(f.categories).length >= 4) { re += 1; ru.push(`${Object.keys(f.categories).length} kinds of section`); }
  if (f.lowConfidenceSegments > confident) { re -= 1; ru.push('Many sections are hard to tell apart'); }

  const browser = f.engine === 'browser';
  const criteria: Record<Criterion, CriterionScore> = {
    visual_quality: { score: clamp(v), confidence: 0.35, evidence: vq, method: 'estimated' },
    originality: { score: clamp(o), confidence: 0.25, evidence: og, method: 'estimated' },
    craft: { score: clamp(k), confidence: 0.6, evidence: cr, method: 'measured' },
    usability: { score: clamp(u), confidence: browser ? 0.6 : 0.45, evidence: us, method: 'measured' },
    responsive: { score: clamp(rp), confidence: browser ? 0.65 : 0.35, evidence: rs, method: 'measured' },
    reusability: { score: clamp(re), confidence: 0.5, evidence: ru, method: 'measured' },
  };
  const total = Math.round(CRITERIA.reduce((a, k2) => a + criteria[k2].score * 10 * (weights[k2] / 100), 0) * 10) / 10;
  return {
    artifact_type: type,
    weights,
    criteria,
    total,
    anti_patterns: ap,
    note: 'Automatic estimate for ordering the review queue. It does not approve or reject anything.',
  };
}

/** Weights always add up to 100, whatever a curator configured. */
export function normalise(w: Weights): Weights {
  const sum = CRITERIA.reduce((a, k) => a + Math.max(0, Number(w[k]) || 0), 0);
  if (!sum) return { ...DEFAULT_WEIGHTS.reference };
  const out = {} as Weights;
  for (const k of CRITERIA) out[k] = Math.round((Math.max(0, Number(w[k]) || 0) / sum) * 1000) / 10;
  return out;
}
