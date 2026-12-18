import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, type Card, type SearchResult } from '../api.ts';
import { Empty, ErrorBox, LivePreview, SearchIcon, useDebounced, useLoad, useNearEnd } from '../ui.tsx';

/**
 * The people's side of the library: a plain component gallery. Big live previews, categories, search,
 * and a page per component with HTML and React to copy. Agents read the same data through /agents.
 */

export const words = (slug: string) => slug.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

/** Category labels from the taxonomy, falling back to the slug in words. */
export function useCategoryNames() {
  const t = useLoad(() => api('/taxonomy', { query: { kind: 'component_category' } }), []);
  return useMemo(() => {
    const m = new Map<string, string>();
    for (const x of (t.data?.items ?? []) as any[]) m.set(x.slug, x.label ?? x.name ?? words(x.slug));
    return (slug?: string | null) => (slug ? m.get(slug) ?? words(slug) : 'Other');
  }, [t.data]);
}

/** Reads every page of a component search (200 a request, the API's limit), so nothing past the first 200 is missed. */
async function everyPage(query: Record<string, string | number | boolean | undefined>): Promise<SearchResult> {
  let first: SearchResult | null = null;
  let items: Card[] = [];
  let offset = 0;
  for (let i = 0; i < 50; i++) {
    const r = await api<SearchResult>('/components', { query: { ...query, limit: 200, offset } });
    first ??= r;
    items = items.concat(r.items);
    if (r.next_offset == null || !r.items.length) break;
    offset = r.next_offset;
  }
  return { ...first!, items, total: Math.max(first!.total, items.length), next_offset: null };
}

/** Every component that has code people may copy. The gallery then shows them a screenful at a time. */
function useAllComponents() {
  return useLoad<SearchResult>(() => everyPage({ has_code: true }), []);
}

/** How many tiles the gallery adds each time people scroll near the end. */
const STEP = 48;

interface Group { slug: string; items: Card[] }
function groupByCategory(items: Card[]): Group[] {
  const m = new Map<string, Card[]>();
  for (const c of items) {
    const k = c.category ?? 'other';
    m.set(k, [...(m.get(k) ?? []), c]);
  }
  return [...m.entries()].map(([slug, list]) => ({ slug, items: list })).sort((a, b) => b.items.length - a.items.length || a.slug.localeCompare(b.slug));
}

const FAV_KEY = 'dil-favourites';
const readFavs = (): string[] => { try { const v = JSON.parse(localStorage.getItem(FAV_KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 500) : []; } catch { return []; } };
const listeners = new Set<() => void>();

/** Saved components, kept in this browser only (no account needed). */
export function useFavourites() {
  const [favs, setFavs] = useState<string[]>(readFavs);
  useEffect(() => {
    const sync = () => setFavs(readFavs());
    listeners.add(sync);
    window.addEventListener('storage', sync);
    return () => { listeners.delete(sync); window.removeEventListener('storage', sync); };
  }, []);
  const toggle = useCallback((id: string) => {
    const now = readFavs();
    const next = now.includes(id) ? now.filter((x) => x !== id) : [id, ...now];
    try { localStorage.setItem(FAV_KEY, JSON.stringify(next)); } catch { /* storage full or off: nothing to save */ }
    listeners.forEach((l) => l());
  }, []);
  return { favs, has: (id: string) => favs.includes(id), toggle };
}

/** Copies a component's HTML straight from a gallery tile. The code is fetched when pressed, shown nowhere, and never run. */
function TileCopy({ id, name }: { id: string; name: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'failed'>('idle');
  const copy = async (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    setState('busy');
    try {
      const r = await api(`/components/${encodeURIComponent(id)}/code`, { query: { format: 'html' } });
      await navigator.clipboard.writeText(String(r.html ?? ''));
      setState('done');
    } catch { setState('failed'); }
    setTimeout(() => setState('idle'), 1800);
  };
  return (
    <button type="button" className="tile-btn tile-copy" onClick={copy} aria-label={`Copy the HTML of ${name}`} aria-live="polite">
      {state === 'done' ? 'Copied' : state === 'failed' ? 'Open to copy' : state === 'busy' ? 'Copying…' : 'Copy HTML'}
    </button>
  );
}

function Heart({ on }: { on: boolean }) {
  return <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>;
}

export const TECH: Record<string, string> = { css: 'HTML and CSS', tailwind: 'Tailwind' };
const LEVEL: Record<string, string> = { simple: 'Simple', intermediate: 'Intermediate', advanced: 'Advanced' };

export function ComponentCard({ c, label, i = 0, fav }: { c: Card; label: (s?: string | null) => string; i?: number; fav?: ReturnType<typeof useFavourites> }) {
  const saved = fav?.has(c.id) ?? false;
  return (
    <li className="ccard" style={{ '--i': i } as CSSProperties}>
      <Link to={`/item/${c.id}`}>
        <div className="ccard-stage">
          <LivePreview id={c.id} title={`Preview of ${c.name}`} thumb look={c.preview} />
          <div className="tile-actions">
            <TileCopy id={c.id} name={c.name} />
            {fav && (
              <button type="button" className={saved ? 'tile-btn tile-fav on' : 'tile-btn tile-fav'} aria-pressed={saved}
                aria-label={saved ? `Remove ${c.name} from saved` : `Save ${c.name}`} title={saved ? 'Saved in this browser' : 'Save in this browser'}
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); fav.toggle(c.id); }}><Heart on={saved} /></button>
            )}
          </div>
        </div>
        <div className="ccard-body">
          <span className="ccard-name">{c.name}</span>
          <span className="ccard-meta">{label(c.category)}</span>
        </div>
      </Link>
    </li>
  );
}

function SearchBox({ value, onChange, onSubmit, autoFocus }: { value: string; onChange: (v: string) => void; onSubmit?: () => void; autoFocus?: boolean }) {
  return (
    <form className="searchbar" role="search" onSubmit={(e) => { e.preventDefault(); onSubmit?.(); }}>
      <SearchIcon />
      <input type="search" placeholder="Search components, like “toggle”, “pricing” or “footer”" value={value} onChange={(e) => onChange(e.target.value)} aria-label="Search components" autoFocus={autoFocus} />
    </form>
  );
}

/** Mixes categories so the wall does not open with ten of one kind. */
function mixed(items: Card[]): Card[] {
  const groups = groupByCategory(items).map((g) => [...g.items]);
  const out: Card[] = [];
  while (groups.some((g) => g.length)) for (const g of groups) { const c = g.shift(); if (c) out.push(c); }
  return out;
}

export function Home() {
  const label = useCategoryNames();
  const res = useAllComponents();
  const fav = useFavourites();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const items = res.data?.items ?? [];
  const groups = groupByCategory(items);
  const wall = useMemo(() => mixed(items).slice(0, 24), [items]);
  return (
    <div className="home">
      <section className="home-hero home-hero-compact">
        <h1>Free UI components you can copy as HTML or React.</h1>
        <p className="lead">Every component shows live, says who made it and under which licence, and copies in one click.</p>
        <SearchBox value={q} onChange={setQ} onSubmit={() => nav(q.trim() ? `/components?q=${encodeURIComponent(q.trim())}` : '/components')} />
        {res.data && <p className="hero-stats"><b>{res.data.total}</b> components <span>·</span> <b>{groups.length}</b> categories <span>·</span> <Link to="/discover">Discover more on other sites</Link></p>}
      </section>

      <ErrorBox error={res.error} />
      <section className="home-block" aria-labelledby="wall">
        <div className="block-head"><h2 id="wall">Latest in the library</h2><Link to="/components">All components →</Link></div>
        {res.loading && !res.data
          ? <div className="cgrid" role="status" aria-label="Loading">{Array.from({ length: 8 }, (_, i) => <div key={i} className="sk sk-thumb" />)}</div>
          : <ul className="cgrid cgrid-wall">{wall.map((c, i) => <ComponentCard key={c.id} c={c} label={label} i={i} fav={fav} />)}</ul>}
      </section>

      {groups.length > 0 && (
        <section className="home-block" aria-labelledby="cats">
          <div className="block-head"><h2 id="cats">Browse by category</h2></div>
          <ul className="chips cat-chips">
            {groups.map((g) => <li key={g.slug}><Link className="chip" to={`/components/${g.slug}`}>{label(g.slug)} <span>{g.items.length}</span></Link></li>)}
          </ul>
        </section>
      )}

      <section className="how" aria-label="How it works">
        <div><b>1. Pick a component</b><span>See it live on a light or dark background, and at desktop, tablet and phone sizes.</span></div>
        <div><b>2. Copy the code</b><span>Take plain HTML, or a React component, or a prompt that tells your coding agent where to get it.</span></div>
        <div><b>3. Keep the credit</b><span>Each page names the author, source and licence, so you know what you may do with it.</span></div>
      </section>

      <aside className="agent-band" aria-labelledby="discover-band">
        <div>
          <p className="eyebrow">Two ways to find UI</p>
          <h2 id="discover-band">Our library, and links to other people's work.</h2>
          <p className="muted">Components here are ours or openly licensed, with credit. Discover lists work from other sites that we may not copy: you get a short note and a link to the original.</p>
        </div>
        <div className="buttons">
          <Link className="button" to="/discover">Open Discover</Link>
          <Link className="button secondary" to="/agents">For AI agents</Link>
        </div>
      </aside>
    </div>
  );
}

export function Gallery() {
  const { category = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const label = useCategoryNames();
  const all = useAllComponents();
  const fav = useFavourites();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const tech = params.get('tech') ?? '';
  const level = params.get('level') ?? '';
  const savedOnly = params.get('saved') === '1';
  const q = useDebounced(query.trim());
  // Search goes to the server, which also matches descriptions and tags; browsing filters what is already here.
  const found = useLoad<SearchResult | null>(() => (q ? everyPage({ query: q, has_code: true }) : Promise.resolve(null)), [q]);
  const groups = groupByCategory(all.data?.items ?? []);
  const base = q ? (found.data?.items ?? []) : (all.data?.items ?? []);
  const shown = base.filter((c) => (!category || c.category === category) && (!tech || c.styling === tech)
    && (!level || c.difficulty === level) && (!savedOnly || fav.has(c.id)));
  // Infinite scroll: show STEP tiles, and add STEP more as the end of the grid comes near.
  const [count, setCount] = useState(STEP);
  useEffect(() => setCount(STEP), [q, category, tech, level, savedOnly]);
  const visible = shown.slice(0, count);
  const hasMore = shown.length > visible.length;
  const endRef = useNearEnd(() => setCount((n) => n + STEP), hasMore, visible.length);
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    setParams(next, { replace: true });
  };
  const setQ = (v: string) => { setQuery(v); set('q', v.trim()); };
  const keep = params.toString() ? `?${params.toString()}` : '';
  const loading = (all.loading && !all.data) || (q && found.loading && !found.data);
  const filtered = !!(tech || level || savedOnly);
  return (
    <div className="gallery">
      <aside className="gallery-side" aria-label="Categories">
        <div className="nav-label">Categories</div>
        <nav>
          <Link to={`/components${keep}`} className={!category ? 'on' : ''}>All components <span>{all.data?.total ?? ''}</span></Link>
          {groups.map((g) => (
            <Link key={g.slug} to={`/components/${g.slug}${keep}`} className={category === g.slug ? 'on' : ''}>
              {label(g.slug)} <span>{g.items.length}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <div className="gallery-main">
        <header className="gallery-head">
          <h1>{savedOnly ? 'Saved components' : category ? label(category) : 'Components'}</h1>
          <p className="lead">{shown.length} {shown.length === 1 ? 'component' : 'components'}. Hover a tile to copy its HTML, or open it to see it at every size and copy it as React.</p>
          <SearchBox value={query} onChange={setQ} />
          <div className="gallery-filters" role="group" aria-label="Filters">
            <label>Technology
              <select value={tech} onChange={(e) => set('tech', e.target.value)}>
                <option value="">Any</option>{Object.entries(TECH).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <label title="Estimated from the size of the code and whether it animates">Difficulty (estimate)
              <select value={level} onChange={(e) => set('level', e.target.value)}>
                <option value="">Any</option>{Object.entries(LEVEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <button type="button" className={savedOnly ? 'chip on' : 'chip'} aria-pressed={savedOnly} onClick={() => set('saved', savedOnly ? '' : '1')}>
              <Heart on={savedOnly} /> Saved <span>{fav.favs.length}</span>
            </button>
            {filtered && <button type="button" className="link" onClick={() => { const n = new URLSearchParams(params); ['tech', 'level', 'saved'].forEach((k) => n.delete(k)); setParams(n, { replace: true }); }}>Clear filters</button>}
          </div>
        </header>
        <ErrorBox error={all.error || found.error} />
        {loading ? <div className="cgrid" role="status" aria-label="Loading">{Array.from({ length: 6 }, (_, i) => <div key={i} className="sk sk-thumb" />)}</div>
          : shown.length ? <ul className="cgrid" aria-busy={(q && found.loading) || undefined}>{visible.map((c, i) => <ComponentCard key={c.id} c={c} label={label} i={i} fav={fav} />)}</ul>
          : <Empty>{savedOnly && !fav.favs.length ? 'Nothing saved yet. Press the heart on any tile to keep it here, in this browser.'
            : q ? <>Nothing matches “{q}”{category ? ` in ${label(category)}` : ''}{filtered ? ' with these filters' : ''}. Try another word{category ? <>, or <Link to={`/components?q=${encodeURIComponent(q)}`}>search all categories</Link></> : ''}.</>
            : filtered ? 'No components match these filters.' : 'No components here yet.'}</Empty>}
        {!loading && hasMore && (
          <div className="lmore" ref={endRef}>
            <button type="button" className="secondary" onClick={() => setCount((n) => n + STEP)}>Show more ({visible.length} of {shown.length})</button>
          </div>
        )}
      </div>
    </div>
  );
}
