import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, mediaSrc, type Card } from './api.ts';
import { isWaking, onWakingChange } from './wake.ts';

/** Loads data and reloads when the key changes. Errors are kept, not thrown. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | Error | null>(null);
  const [loading, setLoading] = useState(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(load, deps);
  const reload = useCallback(async () => {
    setLoading(true);
    try { setData(await run()); setError(null); } catch (e) { setError(e as Error); }
    setLoading(false);
  }, [run]);
  useEffect(() => { void reload(); }, [reload]);
  return { data, error, loading, reload };
}

/**
 * Infinite scroll: calls onMore when the returned element comes within a screen of the viewport.
 * It observes again whenever `count` changes, so a short page that still shows the marker keeps loading.
 */
export function useNearEnd(onMore: () => void, active: boolean, count: number) {
  const ref = useRef<HTMLDivElement | null>(null);
  const cb = useRef(onMore);
  cb.current = onMore;
  useEffect(() => {
    const el = ref.current;
    if (!active || !el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) cb.current(); }, { rootMargin: '800px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [active, count]);
  return ref;
}

export function ErrorBox({ error }: { error: unknown }) {
  if (!error) return null;
  const e = error as ApiError;
  const details = Array.isArray(e.details) ? (e.details as { path?: string; message?: string }[]) : null;
  return (
    <div className="error" role="alert">
      <strong>{e.message ?? String(error)}</strong>
      {details && <ul>{details.map((d, i) => <li key={i}>{d.path ? `${d.path}: ` : ''}{d.message}</li>)}</ul>}
    </div>
  );
}

/** A quiet placeholder while something loads: a few shimmering lines instead of a jump. */
export const Loading = () => (
  <div className="sk-lines" role="status" aria-label="Loading"><span className="sk" /><span className="sk" /><span className="sk" /></div>
);

/** A grid of card-shaped placeholders, so the page keeps its shape while results load. */
export function GridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <ul className="grid" role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="card sk-card" style={{ '--i': i } as React.CSSProperties}>
          <div className="sk sk-thumb" /><div className="sk sk-line short" /><div className="sk sk-line" /><div className="sk sk-line mid" />
        </li>
      ))}
    </ul>
  );
}

/** The item page's shape while it loads. */
export function DetailSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <div className="sk sk-line short" /><div className="sk sk-title" /><div className="sk sk-line mid" /><div className="sk sk-block" />
    </div>
  );
}
export const Empty = ({ children }: { children: ReactNode }) => <p className="empty">{children}</p>;

export function Status({ value }: { value?: string }) {
  if (!value) return null;
  return <span className={`status status-${value}`}>{value.replace(/_/g, ' ')}</span>;
}

export const Sample = () => <span className="badge" title="Sample data, not a real source">sample</span>;

/**
 * A component's stored code drawn live in a sandboxed frame: no scripts run, nothing loads from outside.
 * It is laid out at `width` pixels and scaled down to fit, like a screenshot would be.
 */
export interface PreviewLook { layout?: string; background?: string }

/** The preview page's address, with a picked background colour (six hex digits) when there is one. */
export const previewSrc = (id: string, bg?: string | null) =>
  `/preview/components/${encodeURIComponent(id)}${bg && /^#?[0-9a-f]{6}$/i.test(bg) ? `?bg=${bg.replace('#', '').toLowerCase()}` : ''}`;

export function LivePreview({ id, title, width: w, height: h, thumb = false, look }: { id: string; title: string; width?: number; height?: number; thumb?: boolean; look?: PreviewLook | null }) {
  // A small element (a button, a toggle) is laid out on a small stage, so it shows at a readable size.
  const small = look?.layout === 'center';
  const width = w ?? (small ? 560 : 1280);
  const height = h ?? (small ? 350 : 800);
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(thumb ? 0.25 : 1);
  const [loaded, setLoaded] = useState(false);
  // Show the frame even if its load event was missed (for example, served from the cache before React listened).
  useEffect(() => { setLoaded(false); const t = setTimeout(() => setLoaded(true), 4000); return () => clearTimeout(t); }, [id]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / width) || 1);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={box} className={`${thumb ? 'live live-thumb' : 'live'}${loaded ? ' is-loaded' : ''}`} style={thumb ? undefined : { height: Math.round(height * scale) }}>
      <iframe src={previewSrc(id)} sandbox="" referrerPolicy="no-referrer" loading="lazy" title={title}
        tabIndex={thumb ? -1 : undefined} aria-hidden={thumb || undefined} onLoad={() => setLoaded(true)}
        style={{ width, height, transform: `scale(${scale})` }} />
    </div>
  );
}

/** Screen sizes for the detail preview: the width the page is drawn at and the screen height it starts from. */
export const DEVICES = {
  desktop: { width: 1280, height: 800, label: 'Desktop' },
  tablet: { width: 768, height: 1024, label: 'Tablet' },
  mobile: { width: 390, height: 844, label: 'Phone' },
} as const;
export type Device = keyof typeof DEVICES;

/** How tall a preview page's content is, or null when the page cannot be read. Reads layout only; runs nothing in the page. */
function contentHeight(frame: HTMLIFrameElement | null): number | null {
  try {
    const doc = frame?.contentDocument;
    if (!doc?.body) return null;
    let bottom = doc.body.scrollHeight;
    const all = doc.body.getElementsByTagName('*');
    for (let i = 0; i < all.length && i < 5000; i++) {
      const r = all[i]!.getBoundingClientRect();
      if (r.height > 0 && r.width > 0 && r.bottom > bottom) bottom = r.bottom;
    }
    return Math.min(6000, Math.max(48, Math.ceil(bottom)));
  } catch {
    return null;
  }
}

/**
 * A component drawn at a real screen width, as large as the column allows, with the frame sized to the
 * component's own height. The frame still runs no scripts; the portal only reads its layout.
 */
export function DevicePreview({ id, title, device, bg, small = false }: { id: string; title: string; device: Device; bg?: string | null; small?: boolean }) {
  const { width } = DEVICES[device];
  // A small element sits centred on a short stage rather than a whole screen of empty space.
  const screen = small ? 420 : DEVICES[device].height;
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [avail, setAvail] = useState<number>(width);
  const [height, setHeight] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    setLoaded(false); setHeight(null);
    // The load event can be missed when the page comes from the cache, so look again a little later.
    const look = setTimeout(() => {
      if (frame.current?.contentDocument?.readyState === 'complete') { setLoaded(true); setHeight((v) => v ?? contentHeight(frame.current)); }
    }, 900);
    const show = setTimeout(() => setLoaded(true), 4000);
    return () => { clearTimeout(look); clearTimeout(show); };
  }, [id, device, bg]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setAvail(el.clientWidth || width);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  // Measure once the page has laid out, at the screen height it starts from, so full-screen sections keep their size.
  const onLoad = () => {
    setLoaded(true);
    requestAnimationFrame(() => requestAnimationFrame(() => setHeight(contentHeight(frame.current))));
  };
  const scale = Math.min(1, avail / width);
  const h = height ?? screen;
  const src = previewSrc(id, bg);
  return (
    <figure className={`device device-${device}`}>
      <div ref={box} className="device-stage">
        <div className={`live live-device${loaded ? ' is-loaded' : ''}`} style={{ width: Math.round(width * scale), height: Math.round(h * scale) }}>
          <iframe ref={frame} src={src} sandbox="allow-same-origin" referrerPolicy="no-referrer" title={title} onLoad={onLoad}
            style={{ width, height: h, transform: `scale(${scale})` }} />
        </div>
      </div>
      <figcaption>
        <span>{DEVICES[device].label} · {width} px wide{scale < 1 ? `, shown at ${Math.round(scale * 100)}%` : ''}</span>
        <a href={src} target="_blank" rel="noreferrer noopener">Open full size ↗</a>
      </figcaption>
    </figure>
  );
}

export function Thumb({ src, alt, previewId, kind }: { src?: string | null; alt: string; previewId?: string; kind?: string }) {
  if (src) return <img className="thumb" src={mediaSrc(src)} alt={alt} loading="lazy" />;
  if (previewId) return <LivePreview id={previewId} title={`Live preview of ${alt}`} thumb />;
  if (kind) {
    return (
      <div className={`thumb tile tile-${kind}`} aria-hidden="true">
        <span className="tile-kind"><span>{kind.replace(/_/g, ' ')}</span><span>ADL</span></span>
        <span className="tile-word">{alt}</span>
      </div>
    );
  }
  return <div className="thumb thumb-empty" aria-label="No picture yet">No picture</div>;
}

/** The library's own mark: an index card with one marked row. Original artwork. */
export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 16 16" fill="none">
        <rect x="2" y="3" width="12" height="2" rx="1" fill="currentColor" />
        <rect x="2" y="7" width="8" height="2" rx="1" fill="var(--mark)" />
        <rect x="2" y="11" width="10" height="2" rx="1" fill="currentColor" opacity=".55" />
      </svg>
    </span>
  );
}

export function SearchIcon() {
  return <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="9" cy="9" r="6" /><path d="m13.5 13.5 4 4" strokeLinecap="round" /></svg>;
}

/** Page header: a small label, the title, the intro, and an optional big number on the right. */
export function PageHead({ title, lead, count, countLabel, level = 1 }: { eyebrow?: string; level?: 1 | 2; title: ReactNode; lead?: ReactNode; count?: number | string | null; countLabel?: string }) {
  return (
    <header className="page-head">
      <div>
        {level === 2 ? <h2>{title}</h2> : <h1>{title}</h1>}
        {lead && <p className="lead">{lead}</p>}
      </div>
      {count !== undefined && count !== null && (
        <div className="page-head-side"><div className="big-count">{count}</div>{countLabel && <div className="big-count-label">{countLabel}</div>}</div>
      )}
    </header>
  );
}

export function itemPath(c: { id: string; type?: string }) {
  if (c.type === 'world') return `/worlds/${c.id}`;
  if (c.type === 'token_set' || c.id.startsWith('TOK-')) return `/tokens/${c.id}`;
  return `/item/${c.id}`;
}

export function CardGrid({ items, busy = false }: { items: Card[]; busy?: boolean }) {
  return (
    <ul className="grid" aria-busy={busy || undefined}>
      {items.map((c, i) => (
        <li key={c.id} className="card" style={{ '--i': i } as React.CSSProperties}>
          <Link to={itemPath(c)}>
            <Thumb src={c.thumbnail_url} alt={c.name} previewId={c.type === 'component' ? c.id : undefined} kind={c.type} />
            <div className="card-body">
              <div className="card-id">
                <span>{c.id}</span>
                <span>{c.type.replace(/_/g, ' ')}</span>
                {c.category && c.type === 'component' && <span>{c.category.replace(/-/g, ' ')}</span>}
              </div>
              <div className="card-title">{c.name}</div>
              {(c.world || c.sample || (c.status && c.status !== 'approved')) && (
                <div className="card-meta">
                  {c.world && <span>{c.world.replace(/-/g, ' ')}</span>}
                  {c.sample && <Sample />}
                  {c.status && c.status !== 'approved' && <Status value={c.status} />}
                </div>
              )}
              {c.description && <p className="card-desc">{c.description}</p>}
              {c.why && <p className="card-why">Matched: {c.why.join(', ')}</p>}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** A labelled block of facts. Plain values print as text; lists as chips; objects as nested rows. */
export function Facts({ data, depth = 0 }: { data: unknown; depth?: number }) {
  if (data === null || data === undefined || data === '') return <span className="muted">—</span>;
  if (Array.isArray(data)) {
    if (!data.length) return <span className="muted">—</span>;
    if (data.every((d) => typeof d !== 'object' || d === null)) return <span className="chips">{data.map((d, i) => <span key={i} className="chip">{String(d)}</span>)}</span>;
    return <ol className="facts-list">{data.map((d, i) => <li key={i}><Facts data={d} depth={depth + 1} /></li>)}</ol>;
  }
  if (typeof data === 'object') {
    const entries = Object.entries(data as Record<string, unknown>).filter(([, v]) => v !== undefined && v !== null);
    if (!entries.length) return <span className="muted">—</span>;
    return (
      <dl className={`facts depth-${Math.min(depth, 3)}`}>
        {entries.map(([k, v]) => (
          <div key={k} className="fact"><dt>{k.replace(/_/g, ' ')}</dt><dd><Facts data={v} depth={depth + 1} /></dd></div>
        ))}
      </dl>
    );
  }
  if (typeof data === 'string' && /^https?:\/\//.test(data) && /\/media\//.test(data)) return <a href={data} target="_blank" rel="noreferrer">open picture</a>;
  if (typeof data === 'string' && /^#[0-9a-f]{3,8}$/i.test(data)) return <span className="swatch-inline"><i style={{ background: data }} />{data}</span>;
  return <span>{String(data)}</span>;
}

export function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {note && <p className="note">{note}</p>}
      {children}
    </section>
  );
}

export function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

/** Shown while a sleeping server starts again (free hosting plans stop it after idle minutes). */
export function WakeBanner() {
  const waking = useSyncExternalStore(onWakingChange, isWaking, () => false);
  if (!waking) return null;
  return (
    <div className="wake-banner" role="status" aria-live="polite">
      Waking up the server. On the free plan this can take up to a minute; your request will go through on its own.
    </div>
  );
}

type Theme = 'light' | 'dark';
const THEME_KEY = 'adl-theme';

/** The theme the page shows now: the saved choice, or the device setting. */
export function currentTheme(): Theme {
  const saved = document.documentElement.dataset.theme;
  if (saved === 'light' || saved === 'dark') return saved;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Apply a saved theme before the first paint, so the page does not flash. */
export function applySavedTheme() {
  try { const t = localStorage.getItem(THEME_KEY); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch { /* storage may be blocked */ }
}

/** Switches between light and dark with a soft circular reveal where the browser supports it. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => currentTheme());
  const flip = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
    const apply = () => {
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem(THEME_KEY, next); } catch { /* storage may be blocked */ }
      setTheme(next);
    };
    const root = document.documentElement;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (!calm && doc.startViewTransition) {
      root.classList.add('theme-turn');
      const r = e.currentTarget.getBoundingClientRect();
      root.style.setProperty('--vt-x', `${Math.round(r.left + r.width / 2)}px`);
      root.style.setProperty('--vt-y', `${Math.round(r.top + r.height / 2)}px`);
      const turn = doc.startViewTransition(apply) as { finished?: Promise<unknown> };
      void turn.finished?.finally(() => root.classList.remove('theme-turn'));
    } else if (!calm) {
      root.classList.add('theme-fading');
      apply();
      setTimeout(() => root.classList.remove('theme-fading'), 400);
    } else apply();
  };
  const dark = theme === 'dark';
  return (
    <button type="button" className="theme-toggle secondary" onClick={flip} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} title={dark ? 'Light theme' : 'Dark theme'}>
      {dark
        ? <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10" cy="10" r="3.6" /><path d="M10 1.8v2.1M10 16.1v2.1M1.8 10h2.1M16.1 10h2.1M4.2 4.2l1.5 1.5M14.3 14.3l1.5 1.5M4.2 15.8l1.5-1.5M14.3 5.7l1.5-1.5" strokeLinecap="round" /></svg>
        : <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M16.5 12.3A7 7 0 0 1 7.7 3.5a7 7 0 1 0 8.8 8.8Z" strokeLinejoin="round" /></svg>}
      <span>{dark ? 'Light' : 'Dark'}</span>
    </button>
  );
}
