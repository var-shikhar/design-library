import type { Ctx } from '../context.ts';
import type { ImportOptions } from '../domain/schemas.ts';
import type { Inspector, PageInspection } from '../capture/types.ts';

/** One page the pipeline will capture: a live URL or an uploaded HTML document. */
export interface PageTarget {
  url?: string;          // live URL (fetched through the SSRF guard)
  html?: string;         // uploaded HTML (never runs scripts)
  baseUrl?: string;      // for resolving relative links in uploads
  title?: string;
  assets?: Record<string, Buffer>; // files that came with an upload (CSS, images), keyed by relative path
  imageOnly?: { key: string; mediaType: string; width?: number; height?: number }; // a screenshot upload: nothing to inspect but the picture
  documentOnly?: { key: string; mediaType: string }; // a PDF: stored, not rendered
  missingAssets?: string[]; // local files an uploaded page referred to that were not in the archive
  sourcePath?: string;   // the page's path inside an uploaded archive or repository
}

export interface ExpandedItem { url: string; title?: string; worlds?: string[]; tags?: string[] }

export interface InspectResult {
  title?: string;
  finalUrl?: string;
  robots: { checked: boolean; allowed: boolean; detail: string };
  headers?: Record<string, string>;
  notes: string[];
  /** Same-site links found on the start page, used to choose further pages. */
  links?: string[];
  /** robots.txt body, when one was read, so later pages can be checked against it. */
  robotsTxt?: string;
  /** Rights the source itself states (a repository's licence file). Merged over getProvenance. */
  provenance?: Partial<ProvenanceInfo>;
}

export interface ProvenanceInfo {
  source_url?: string;
  import_method: string;
  capture_date: string;
  licence: string;
  permission_status: 'unknown' | 'not_granted' | 'granted' | 'public_licence' | 'owned' | 'sample';
  original_author?: string;
  attribution?: string;
  restrictions: string[];
}

/**
 * The contract every import source implements. The pipeline only talks to this interface,
 * so new sources (a design tool's API, another repository host) plug in without touching it.
 */
export interface SourceAdapter<I = any> {
  name: string;
  canHandle(input: unknown): input is I;
  validate(ctx: Ctx, input: I): Promise<{ normalized: I; title?: string; url?: string }>;
  inspect(ctx: Ctx, input: I, options: ImportOptions): Promise<InspectResult>;
  /** Lists the pages to capture, in order, within the page limit. */
  identifyPages(ctx: Ctx, input: I, options: ImportOptions, inspected: InspectResult): Promise<PageTarget[]>;
  capture(ctx: Ctx, target: PageTarget, inspector: Inspector, options: ImportOptions): Promise<PageInspection>;
  /** Raw files for authorised extraction. Only called when rights allow reuse. */
  extract(ctx: Ctx, target: PageTarget, input: I): Promise<Record<string, Buffer>>;
  /**
   * Sources that list other sources (bulk lists, sitemaps) expand into child URL imports
   * instead of capturing pages themselves.
   */
  expand?(ctx: Ctx, input: I, options: ImportOptions): Promise<{ items: ExpandedItem[]; skipped: { url: string; reason: string }[] }>;
  getProvenance(input: I, options: ImportOptions): ProvenanceInfo;
  getLimitations(input: I, options: ImportOptions): string[];
}
