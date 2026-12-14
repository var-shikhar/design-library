import type { Config } from '../config.ts';
import type { NetPolicy } from '../security/net.ts';
import type { Inspector } from './types.ts';
import { StaticInspector } from './static.ts';
import { BrowserInspector } from './browser.ts';

export function netPolicy(config: Config): NetPolicy {
  return {
    allowPrivateHosts: config.security.allowPrivateHosts,
    timeoutMs: config.capture.timeoutMs,
    maxBytes: config.capture.maxBytes,
    maxRedirects: config.capture.maxRedirects,
  };
}

export interface ChosenInspector {
  inspector: Inspector;
  /** Why this engine was used, including any fallback, for the import record. */
  note: string;
}

/**
 * Picks the engine for one import. `auto` prefers the real browser and falls back to static
 * inspection when Chromium is not available, saying so. `browser` fails if Chromium is missing.
 */
export async function chooseInspector(
  config: Config,
  requested: 'auto' | 'static' | 'browser',
  screenshot?: (viewport: string, png: Buffer) => Promise<string>,
): Promise<ChosenInspector> {
  const policy = netPolicy(config);
  const engine = requested === 'auto' ? config.capture.engine : requested;
  if (engine === 'static') return { inspector: new StaticInspector({ policy }), note: 'Static engine requested' };
  const browser = new BrowserInspector({ policy, chromiumPath: config.capture.chromiumPath, screenshot });
  const ok = await browser.available();
  if (ok.ok) return { inspector: browser, note: 'Browser engine (Chromium)' };
  if (engine === 'browser') throw Object.assign(new Error(`The browser engine was requested but is not available: ${ok.reason}`), { code: 'engine_unavailable' });
  return { inspector: new StaticInspector({ policy }), note: `Fell back to static inspection: ${ok.reason}` };
}
