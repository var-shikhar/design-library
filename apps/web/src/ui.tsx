import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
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

export const Loading = () => <p className="muted">Loading…</p>;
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
export function LivePreview({ id, title, width = 1280, height = 800, thumb = false }: { id: string; title: string; width?: number; height?: number; thumb?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(thumb ? 0.25 : 1);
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
    <div ref={box} className={thumb ? 'live live-thumb' : 'live'} style={thumb ? undefined : { height: Math.round(height * scale) }}>
      <iframe src={`/preview/components/${encodeURIComponent(id)}`} sandbox="" referrerPolicy="no-referrer" loading="lazy" title={title}
        tabIndex={thumb ? -1 : undefined} aria-hidden={thumb || undefined}
        style={{ width, height, transform: `scale(${scale})` }} />
    </div>
  );
}

export function Thumb({ src, alt, previewId }: { src?: string | null; alt: string; previewId?: string }) {
  if (src) return <img className="thumb" src={mediaSrc(src)} alt={alt} loading="lazy" />;
  if (previewId) return <LivePreview id={previewId} title={`Live preview of ${alt}`} thumb />;
  return <div className="thumb thumb-empty" aria-label="No picture yet">No picture</div>;
}

export function itemPath(c: { id: string; type?: string }) {
  if (c.type === 'world') return `/worlds/${c.id}`;
  if (c.type === 'token_set' || c.id.startsWith('TOK-')) return `/tokens/${c.id}`;
  return `/item/${c.id}`;
}

export function CardGrid({ items }: { items: Card[] }) {
  return (
    <ul className="grid">
      {items.map((c) => (
        <li key={c.id} className="card">
          <Link to={itemPath(c)}>
            <Thumb src={c.thumbnail_url} alt={c.name} previewId={c.type === 'component' ? c.id : undefined} />
            <div className="card-body">
              <div className="card-title">{c.name}</div>
              <div className="card-meta">
                <span>{c.type.replace(/_/g, ' ')}</span>
                {c.category && <span>{c.category}</span>}
                {c.world && <span>{c.world}</span>}
                {c.sample && <Sample />}
                {c.status && c.status !== 'approved' && <Status value={c.status} />}
              </div>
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
