import { z } from 'zod';

export const slug = z.string().min(1).max(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'lower-case words joined by hyphens');

export const REVIEW_STATUSES = ['discovered', 'queued', 'analysing', 'pending_review', 'needs_revision', 'approved', 'rejected', 'archived', 'reverification_required'] as const;
export const reviewStatus = z.enum(REVIEW_STATUSES);
export type ReviewStatus = z.infer<typeof reviewStatus>;

export const RECONSTRUCTION_STATUSES = ['original_authorised', 'independently_reconstructed', 'partially_reconstructed', 'reference_only', 'human_authored'] as const;
export const reconstructionStatus = z.enum(RECONSTRUCTION_STATUSES);

export const TAXONOMY_KINDS = ['discipline', 'industry', 'component_category', 'interaction_category', 'anti_pattern_category', 'page_type', 'framework', 'tag'] as const;
export const taxonomyKind = z.enum(TAXONOMY_KINDS);

export const taxonomyTermInput = z.object({
  kind: taxonomyKind,
  slug,
  name: z.string().min(1).max(120),
  description: z.string().max(2000).default(''),
  parent_slug: slug.nullable().optional(),
  data: z.record(z.unknown()).default({}),
  sort: z.number().int().default(0),
});

export const worldCharacteristics = z.object({
  visual: z.array(z.string()).default([]),
  typography: z.array(z.string()).default([]),
  colour: z.array(z.string()).default([]),
  composition: z.array(z.string()).default([]),
  spacing: z.array(z.string()).default([]),
  imagery: z.array(z.string()).default([]),
  motion: z.array(z.string()).default([]),
  signals: z.object({
    fonts: z.array(z.string()).default([]),
    keywords: z.array(z.string()).default([]),
    radius: z.enum(['none', 'small', 'medium', 'large', 'any']).default('any'),
    saturation: z.enum(['muted', 'balanced', 'vivid', 'any']).default('any'),
    density: z.enum(['airy', 'balanced', 'dense', 'any']).default('any'),
  }).default({}),
});

export const designWorldInput = z.object({
  slug,
  name: z.string().min(1).max(120),
  description: z.string().min(1).max(4000),
  characteristics: worldCharacteristics.default({}),
  typical_industries: z.array(slug).default([]),
  applications: z.array(z.string()).default([]),
  anti_patterns: z.array(z.string()).default([]),
  related: z.array(slug).default([]),
  sort: z.number().int().default(0),
});

export const rights = z.object({
  licence: z.string().max(200).default('unknown'),
  permission_status: z.enum(['unknown', 'not_granted', 'granted', 'public_licence', 'owned', 'sample']).default('unknown'),
  owner: z.string().max(200).optional(),
  original_author: z.string().max(200).optional(),
  attribution: z.string().max(500).optional(),
  restrictions: z.array(z.string()).default([]),
  /** The importer confirms they hold rights to reuse the original implementation. */
  authorised_reuse: z.boolean().default(false),
});
export type Rights = z.infer<typeof rights>;

const viewport = z.object({ name: z.string().min(1).max(40), width: z.number().int().min(240).max(3840), height: z.number().int().min(240).max(4000) });
export const DEFAULT_VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 834, height: 1112 },
  { name: 'mobile', width: 390, height: 844 },
];

export const importOptions = z.object({
  viewports: z.array(viewport).min(1).max(6).default(DEFAULT_VIEWPORTS),
  engine: z.enum(['auto', 'static', 'browser']).default('auto'),
  maxPages: z.number().int().min(1).max(50).default(5),
  analyse: z.boolean().default(true),
  /** Cut the detected sections into component references (screenshots and a design breakdown). */
  components: z.boolean().default(true),
  rights: rights.default({}),
  title: z.string().max(200).optional(),
  is_sample: z.boolean().default(false),
  /** Import even when a reference for the same address already exists. */
  allow_duplicate: z.boolean().default(false),
});
export type ImportOptions = z.infer<typeof importOptions>;

export const urlImportInput = z.object({ url: z.string().min(1).max(2048), options: importOptions.default({}) });
export const bulkImportInput = z.object({
  urls: z.array(z.string().min(1).max(2048)).min(1).max(200).optional(),
  csv: z.string().max(500_000).optional(),
  json: z.string().max(500_000).optional(),
  options: importOptions.default({}),
}).refine((v) => v.urls || v.csv || v.json, 'Provide urls, csv or json');
export const sitemapImportInput = z.object({ url: z.string().min(1).max(2048), limit: z.number().int().min(1).max(200).default(20), options: importOptions.default({}) });
export const repositoryImportInput = z.object({
  url: z.string().min(1).max(2048),
  ref: z.string().max(200).default('HEAD'),
  paths: z.array(z.string().max(500)).max(50).default([]),
  options: importOptions.default({}),
});

/** Versioned component manifest. Every package is validated against this before publication. */
export const MANIFEST_SCHEMA_VERSION = '1.0';
export const manifestV1 = z.object({
  schema_version: z.literal('1.0'),
  id: z.string().regex(/^CMP-\d{4,}$/),
  name: z.string().min(1),
  description: z.string().default(''),
  category: slug,
  worlds: z.array(slug).min(1),
  primary_world: slug,
  industries: z.array(slug).default([]),
  variants: z.array(z.object({ slug, name: z.string(), default: z.boolean().default(false) })).min(1),
  responsive: z.boolean(),
  interactive: z.boolean(),
  interactions: z.array(z.object({ type: z.string(), evidence: z.enum(['observed', 'inferred', 'supplied']), detail: z.string().default('') })).default([]),
  implementation: z.object({
    frameworks: z.array(z.enum(['react', 'html'])).min(1),
    entry: z.record(z.string()),
    styling: z.enum(['css-variables', 'tailwind', 'css']).default('css-variables'),
  }),
  tokens: z.object({ token_set: z.string().nullable(), refs: z.array(z.string()) }),
  dependencies: z.array(z.object({ kind: z.string(), name: z.string(), version: z.string().optional(), required: z.boolean() })).default([]),
  files: z.array(z.object({ path: z.string(), kind: z.string(), media_type: z.string(), sha256: z.string() })).min(1),
  provenance: z.object({
    source: z.string().nullable(),
    reference_id: z.string().nullable(),
    segment_id: z.string().nullable(),
    import_method: z.string(),
    captured_at: z.string().nullable(),
    reconstruction: reconstructionStatus,
    permission_status: z.string(),
    licence: z.string(),
    is_sample: z.boolean(),
  }),
  accessibility: z.object({ checks: z.array(z.object({ id: z.string(), passed: z.boolean(), detail: z.string() })) }).default({ checks: [] }),
  approval_status: reviewStatus,
  version: z.number().int().min(1),
});
export type ManifestV1 = z.infer<typeof manifestV1>;

export const tokenSetSchema = z.object({
  colour: z.array(z.object({ name: z.string(), value: z.string(), role: z.string().optional(), count: z.number().optional() })).default([]),
  typography: z.object({
    families: z.array(z.object({ name: z.string(), stack: z.string(), role: z.string().optional(), count: z.number().optional() })).default([]),
    weights: z.array(z.number()).default([]),
    scale: z.array(z.object({ name: z.string(), size: z.string(), px: z.number().optional() })).default([]),
    line_heights: z.array(z.string()).default([]),
    letter_spacing: z.array(z.string()).default([]),
  }).default({}),
  spacing: z.array(z.object({ name: z.string(), value: z.string(), px: z.number().optional() })).default([]),
  containers: z.array(z.string()).default([]),
  grids: z.array(z.string()).default([]),
  borders: z.array(z.string()).default([]),
  radii: z.array(z.object({ name: z.string(), value: z.string(), px: z.number().optional() })).default([]),
  shadows: z.array(z.string()).default([]),
  motion: z.object({ durations: z.array(z.string()).default([]), easings: z.array(z.string()).default([]) }).default({}),
  breakpoints: z.array(z.object({ name: z.string(), query: z.string(), px: z.number().optional() })).default([]),
  z_index: z.array(z.number()).default([]),
});
export type TokenSet = z.infer<typeof tokenSetSchema>;

export const reviewAction = z.object({ note: z.string().max(4000).optional() });

export const componentPatch = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(4000).optional(),
  category: slug.optional(),
  primary_world: slug.optional(),
  worlds: z.array(slug).optional(),
  industries: z.array(slug).optional(),
  disciplines: z.array(slug).optional(),
  interactions: z.array(slug).optional(),
  tags: z.array(slug).optional(),
  restricted: z.boolean().optional(),
  analysis: z.record(z.unknown()).optional(),
});

export const segmentEdit = z.discriminatedUnion('op', [
  z.object({ op: z.literal('rename'), segment_id: z.string(), label: z.string().min(1).max(120) }),
  z.object({ op: z.literal('recategorize'), segment_id: z.string(), category: slug }),
  z.object({ op: z.literal('split'), segment_id: z.string() }),
  z.object({ op: z.literal('merge'), segment_ids: z.array(z.string()).min(2).max(10), label: z.string().max(120).optional() }),
  z.object({ op: z.literal('delete'), segment_id: z.string() }),
  z.object({ op: z.literal('restore'), segment_id: z.string() }),
]);
export type SegmentEdit = z.infer<typeof segmentEdit>;

export const compositionRequest = z.object({
  brief: z.string().min(3).max(2000),
  worlds: z.array(slug).max(4).optional(),
  industry: slug.optional(),
  page_type: z.enum(['landing', 'marketing', 'portfolio', 'pricing', 'dashboard', 'article', 'product']).optional(),
  component_ids: z.array(z.string()).max(12).optional(),
  sections: z.array(slug).max(12).optional(),
  include_unapproved: z.boolean().default(false),
});
export type CompositionRequest = z.infer<typeof compositionRequest>;

export const searchQuery = z.object({
  q: z.string().max(500).optional(),
  type: z.enum(['component', 'reference', 'world', 'pattern', 'interaction', 'anti_pattern', 'any']).default('any'),
  world: z.string().optional(),
  discipline: z.string().optional(),
  industry: z.string().optional(),
  page_type: z.string().optional(),
  category: z.string().optional(),
  interaction: z.string().optional(),
  device: z.enum(['desktop', 'tablet', 'mobile']).optional(),
  framework: z.string().optional(),
  tag: z.string().optional(),
  min_quality: z.coerce.number().min(0).max(100).optional(),
  status: z.string().optional(),
  include_unapproved: z.coerce.boolean().default(false),
  layers: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  cursor: z.string().optional(),
  max_tokens: z.coerce.number().int().min(200).max(50_000).optional(),
});
export type SearchQuery = z.infer<typeof searchQuery>;
