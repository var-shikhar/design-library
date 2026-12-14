/** Shared shape produced by both inspection engines (static and browser). */

export interface Box { x: number; y: number; w: number; h: number }

export interface InspectedNode {
  path: string;            // stable DOM path, e.g. body>header:0>nav:0
  tag: string;
  id?: string;
  classes: string[];
  role?: string;
  attrs: Record<string, string>;   // whitelisted attributes only (href, src, alt, type, aria-*, name, placeholder)
  text: string;                    // own + descendant text, collapsed and truncated
  styles: Record<string, string>;  // resolved styles at the primary (desktop) viewport
  responsive?: Record<string, Record<string, string>>; // viewport name -> properties that differ from desktop
  boxes?: Record<string, Box>;     // viewport name -> layout box (browser engine only)
  children: InspectedNode[];
}

export type EvidenceLevel = 'observed' | 'inferred' | 'supplied';

export interface InteractionEvidence {
  type: string;              // taxonomy slug, e.g. hover, focus, disclosure, animation
  target: string;            // dom path or selector
  level: EvidenceLevel;
  method: 'css-declared' | 'browser-verified' | 'dom-semantics' | 'user-supplied';
  detail: string;
}

export interface ViewportCapture {
  name: string;
  width: number;
  height: number;
  screenshotKey?: string;     // only when a real browser produced a screenshot
  documentHeight?: number;
  horizontalOverflow?: boolean;
}

export interface PageInspection {
  url: string;
  finalUrl: string;
  title: string;
  lang?: string;
  engine: 'static' | 'browser';
  html: string;               // sanitized snapshot: scripts, handlers and embeds removed, URLs absolutized
  css: string;                // collected CSS (inline <style> + same-origin/allowed stylesheets)
  root: InspectedNode;
  viewports: ViewportCapture[];
  interactions: InteractionEvidence[];
  mediaQueries: string[];
  customProperties: Record<string, string>;
  stylesheets: { url: string; status: string; bytes: number }[];
  fonts: { family: string; source: 'font-face' | 'stack' | 'link'; url?: string }[];
  links: string[];            // same-site links discovered (for page identification)
  limitations: string[];
  timings: { fetchMs: number; parseMs: number };
}

export interface Inspector {
  name: 'static' | 'browser';
  available(): Promise<{ ok: boolean; reason?: string }>;
  inspect(input: { url?: string; html?: string; baseUrl?: string; viewports: { name: string; width: number; height: number }[] }): Promise<PageInspection>;
}
