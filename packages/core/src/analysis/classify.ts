import type { SiteFacts } from './facts.ts';

/**
 * Deterministic classification. Every label carries a confidence and the evidence behind it, and all of
 * them are suggestions: a curator accepts or corrects them during review. Nothing here is written to the
 * reference's curated world or industry fields.
 */

export interface Label { slug: string; confidence: number; evidence: string[] }

export interface WorldSignals {
  slug: string;
  signals: { fonts?: string[]; keywords?: string[]; radius?: string; saturation?: string; density?: string };
}

export interface Classification {
  worlds: Label[];
  industries: Label[];
  disciplines: Label[];
  page_types: Label[];
  component_types: Label[];
  interaction_types: Label[];
  device_support: Label[];
  implementation: Label[];
  accessibility: { checks: { id: string; passed: boolean | null; detail: string }[]; score: number };
  tags: string[];
}

const round = (x: number) => Math.round(x * 100) / 100;

function wordHits(text: string, words: string[]): string[] {
  const lower = ` ${text.toLowerCase()} `;
  return words.filter((w) => new RegExp(`[^a-z]${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^a-z]`).test(lower));
}

export function classifyWorlds(f: SiteFacts, worlds: WorldSignals[]): Label[] {
  const families = f.signals.families.join(' | ');
  const text = f.text.slice(0, 20_000);
  const out: Label[] = [];
  for (const w of worlds) {
    const s = w.signals ?? {};
    const evidence: string[] = [];
    let score = 0;
    const fontHits = (s.fonts ?? []).filter((x) => families.includes(x));
    if (fontHits.length) { score += 0.35; evidence.push(`Typeface in use: ${fontHits.slice(0, 2).join(', ')}`); }
    const kw = wordHits(text, s.keywords ?? []);
    if (kw.length) { score += Math.min(0.25, 0.1 * kw.length); evidence.push(`Words on the page: ${kw.slice(0, 4).join(', ')}`); }
    if (s.radius && s.radius !== 'any') {
      if (s.radius === f.signals.radius) { score += 0.15; evidence.push(`Corner radius is ${f.signals.radius}`); }
    } else if (s.radius === 'any') score += 0.05;
    if (s.saturation && s.saturation === f.signals.saturation) { score += 0.15; evidence.push(`Colour is ${f.signals.saturation}`); }
    if (s.density && s.density === f.signals.density) { score += 0.1; evidence.push(`Spacing feels ${f.signals.density}`); }
    if (evidence.length >= 2) out.push({ slug: w.slug, confidence: round(Math.min(0.9, score)), evidence });
  }
  return out.sort((a, b) => b.confidence - a.confidence).filter((l) => l.confidence >= 0.3).slice(0, 3);
}

/** Industry vocabulary. Matching words in the page text are the evidence. */
const INDUSTRY_WORDS: Record<string, string[]> = {
  'architecture-interior': ['architecture', 'architects', 'architectural', 'interiors', 'interior design', 'residential', 'buildings'],
  'fashion-luxury': ['collection', 'couture', 'atelier', 'jewellery', 'jewelry', 'fashion', 'leather', 'maison'],
  healthcare: ['patients', 'clinic', 'clinical', 'health', 'care team', 'medical', 'doctor'],
  'finance-fintech': ['payments', 'banking', 'invest', 'portfolio', 'interest', 'loans', 'finance'],
  'legal-professional': ['law firm', 'counsel', 'litigation', 'solicitors', 'attorneys', 'advisory'],
  'technology-saas': ['platform', 'api', 'integrations', 'dashboard', 'workflow', 'teams', 'software', 'pricing'],
  education: ['students', 'courses', 'learning', 'curriculum', 'school', 'university'],
  automotive: ['vehicle', 'cars', 'test drive', 'dealership', 'electric range'],
  hospitality: ['rooms', 'reservations', 'menu', 'restaurant', 'hotel', 'stay', 'dining'],
  'real-estate': ['properties', 'listings', 'bedrooms', 'for sale', 'rent', 'realty'],
  'media-publishing': ['journal', 'stories', 'subscribe', 'editorial', 'issue', 'magazine', 'newsletter'],
  'e-commerce': ['add to cart', 'basket', 'shop', 'checkout', 'free shipping', 'in stock'],
  'creative-agencies': ['agency', 'branding', 'campaigns', 'clients', 'our work', 'case studies'],
  'manufacturing-industrial': ['manufacturing', 'machinery', 'plant', 'engineering', 'capacity', 'industrial'],
};

export function classifyIndustries(f: SiteFacts): Label[] {
  const text = f.text.slice(0, 20_000);
  const out: Label[] = [];
  for (const [slug, words] of Object.entries(INDUSTRY_WORDS)) {
    const hits = wordHits(text, words);
    if (hits.length >= 2) out.push({ slug, confidence: round(Math.min(0.85, 0.25 + 0.15 * hits.length)), evidence: [`Words on the page: ${hits.slice(0, 5).join(', ')}`] });
  }
  return out.sort((a, b) => b.confidence - a.confidence).slice(0, 3);
}

const CATEGORY_DISCIPLINE: Record<string, string> = {
  navigation: 'navigation', pricing: 'marketing-design', 'product-listings': 'e-commerce-design', 'product-details': 'e-commerce-design',
  checkout: 'e-commerce-design', dashboards: 'dashboard-design', charts: 'data-visualisation', forms: 'ux-patterns', tables: 'data-visualisation',
};

export function classifyDisciplines(f: SiteFacts, allowed: string[]): Label[] {
  const out = new Map<string, Label>();
  const add = (slug: string, confidence: number, ev: string) => {
    if (!allowed.includes(slug)) return;
    const cur = out.get(slug);
    if (cur) { cur.confidence = round(Math.min(0.9, cur.confidence + 0.1)); cur.evidence.push(ev); }
    else out.set(slug, { slug, confidence: confidence, evidence: [ev] });
  };
  add('website-design', 0.6, `${f.pages} captured page${f.pages === 1 ? '' : 's'}`);
  if (f.tokens.typography.families.length && f.signals.typeRatio >= 3) add('typography', 0.5, `Type scale spans ${f.signals.typeRatio.toFixed(1)}×`);
  if (f.responsive.mediaQueries > 0) add('responsive-design', 0.5, `${f.responsive.mediaQueries} media queries`);
  if (f.interactions.observed.length >= 3) add('interaction-design', 0.45, `${f.interactions.observed.length} observed interactions`);
  if (f.customProperties >= 8) add('design-systems', 0.45, `${f.customProperties} CSS custom properties`);
  if (f.tokens.motion.durations.length) add('motion-design', 0.35, `Transitions of ${f.tokens.motion.durations.slice(0, 2).join(', ')}`);
  if (f.categories['editorial'] || f.categories['content-sections'] >= 3) add('editorial-design', 0.4, 'Long-form content sections');
  for (const [cat, d] of Object.entries(CATEGORY_DISCIPLINE)) if (f.categories[cat]) add(d, 0.45, `Has a ${cat.replace(/-/g, ' ')} section`);
  return [...out.values()].sort((a, b) => b.confidence - a.confidence).slice(0, 6);
}

export function classifyPageTypes(pageTypes: (string | null)[], f: SiteFacts): Label[] {
  const out = new Map<string, Label>();
  for (const t of pageTypes) {
    const slug = t === 'home' || !t ? 'landing' : t === 'editorial' ? 'article' : t === 'docs' ? 'documentation' : t;
    const cur = out.get(slug);
    if (cur) cur.evidence.push('Another captured page of this type');
    else out.set(slug, { slug, confidence: t ? 0.7 : 0.5, evidence: [t ? `URL path reads as ${t}` : 'Start page of the site'] });
  }
  if (f.categories['pricing'] && !out.has('pricing')) out.set('pricing', { slug: 'pricing', confidence: 0.45, evidence: ['Has a pricing section'] });
  if (f.categories['contact'] && !out.has('contact')) out.set('contact', { slug: 'contact', confidence: 0.4, evidence: ['Has a contact section'] });
  return [...out.values()];
}

export function componentTypes(f: SiteFacts): Label[] {
  return Object.entries(f.categories)
    .sort((a, b) => b[1] - a[1])
    .map(([slug, n]) => ({ slug, confidence: 0.6, evidence: [`${n} detected section${n === 1 ? '' : 's'}`] }));
}

/** Only interactions that were observed or supplied become labels. Inferred ones are listed separately. */
export function interactionTypes(f: SiteFacts): Label[] {
  const by = new Map<string, number>();
  for (const i of [...f.interactions.observed, ...f.interactions.supplied]) by.set(i.type, (by.get(i.type) ?? 0) + 1);
  return [...by.entries()].map(([slug, n]) => ({
    slug,
    confidence: 0.9,
    evidence: [`${n} observed instance${n === 1 ? '' : 's'}`],
  }));
}

export function deviceSupport(f: SiteFacts): Label[] {
  const r = f.responsive;
  const out: Label[] = [{ slug: 'desktop', confidence: 0.9, evidence: ['Captured at desktop width'] }];
  const mobileEv: string[] = [];
  let mobile = 0.2;
  if (r.mediaQueries) { mobile += 0.3; mobileEv.push(`${r.mediaQueries} media queries`); }
  if (r.nodesWithResponsiveStyles) { mobile += 0.2; mobileEv.push(`${r.nodesWithResponsiveStyles} elements change at smaller widths`); }
  if (r.viewportsMeasured.includes('mobile') && !r.overflowViewports.includes('mobile')) { mobile += 0.2; mobileEv.push('No sideways scrolling at mobile width'); }
  if (r.overflowViewports.includes('mobile')) { mobile -= 0.3; mobileEv.push('Scrolls sideways at mobile width'); }
  if (mobile >= 0.4) out.push({ slug: 'mobile', confidence: round(Math.min(0.9, mobile)), evidence: mobileEv });
  if (mobile >= 0.4 && r.breakpoints.some((b) => b >= 700 && b <= 1100)) out.push({ slug: 'tablet', confidence: 0.5, evidence: [`Breakpoint near tablet width (${r.breakpoints.filter((b) => b >= 700 && b <= 1100).join(', ')}px)`] });
  return out;
}

export function implementation(f: SiteFacts): Label[] {
  const out: Label[] = [{ slug: 'html', confidence: 0.9, evidence: ['Rendered HTML and CSS were captured'] }];
  if (f.customProperties) out.push({ slug: 'css-variables', confidence: 0.85, evidence: [`${f.customProperties} custom properties`] });
  if (f.signals.families.length && f.tokens.grids.some((g) => g !== 'none')) out.push({ slug: 'css-grid', confidence: 0.7, evidence: ['grid-template-columns in use'] });
  return out;
}

export function accessibility(f: SiteFacts): Classification['accessibility'] {
  const checks: Classification['accessibility']['checks'] = [];
  const c = f.signals.bodyContrast;
  checks.push({ id: 'body-contrast', passed: c === undefined ? null : c >= 4.5, detail: c === undefined ? 'Could not pair text and background colours' : `Body text contrast ${c.toFixed(2)}:1` });
  checks.push({ id: 'image-alt', passed: f.images.total ? f.images.withAlt === f.images.total : null, detail: `${f.images.withAlt} of ${f.images.total} images have alt text` });
  checks.push({ id: 'form-labels', passed: f.forms.fields ? f.forms.labelled >= f.forms.fields : null, detail: `${f.forms.labelled} of ${f.forms.fields} fields have a label` });
  checks.push({ id: 'single-h1', passed: f.h1Count >= 1 && f.h1Count <= f.pages, detail: `${f.h1Count} h1 across ${f.pages} page${f.pages === 1 ? '' : 's'}` });
  checks.push({ id: 'heading-order', passed: f.headings.length ? f.headingSkips === 0 : null, detail: f.headingSkips ? `${f.headingSkips} skipped heading level${f.headingSkips === 1 ? '' : 's'}` : 'Headings do not skip levels' });
  checks.push({ id: 'lang', passed: f.langDeclared, detail: f.langDeclared ? 'Page language is declared' : 'Page language is not declared' });
  checks.push({ id: 'link-text', passed: f.links.total ? f.links.vague === 0 : null, detail: `${f.links.vague} vague link text${f.links.vague === 1 ? '' : 's'} ("read more", "click here")` });
  const focus = f.interactions.observed.filter((i) => i.type === 'focus');
  const noIndicator = focus.filter((i) => /no outline/.test(i.detail)).length;
  checks.push({
    id: 'focus-visible',
    passed: focus.length ? noIndicator === 0 : null,
    detail: focus.length ? `${focus.length - noIndicator} of ${focus.length} focused elements show an indicator` : 'Keyboard focus was not tested (needs the browser engine)',
  });
  const known = checks.filter((x) => x.passed !== null);
  const score = known.length ? Math.round((known.filter((x) => x.passed).length / known.length) * 100) : 0;
  return { checks, score };
}

export function tagsFor(f: SiteFacts): string[] {
  const t = new Set<string>();
  if (f.signals.dark) t.add('dark-theme');
  if (f.signals.serif) t.add('serif');
  if (f.signals.mono) t.add('monospace');
  t.add(`${f.signals.density}-spacing`);
  t.add(`${f.signals.saturation}-colour`);
  if (f.signals.radius !== 'none') t.add(`${f.signals.radius}-radius`); else t.add('square-corners');
  if (f.gradients >= 3) t.add('gradients');
  if (f.tokens.motion.durations.length) t.add('transitions');
  return [...t];
}

export function classify(f: SiteFacts, opts: { worlds: WorldSignals[]; disciplines: string[]; pageTypes: (string | null)[] }): Classification {
  return {
    worlds: classifyWorlds(f, opts.worlds),
    industries: classifyIndustries(f),
    disciplines: classifyDisciplines(f, opts.disciplines),
    page_types: classifyPageTypes(opts.pageTypes, f),
    component_types: componentTypes(f),
    interaction_types: interactionTypes(f),
    device_support: deviceSupport(f),
    implementation: implementation(f),
    accessibility: accessibility(f),
    tags: tagsFor(f),
  };
}
