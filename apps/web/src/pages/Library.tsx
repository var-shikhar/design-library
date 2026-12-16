import { useMemo, useState, type CSSProperties } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, type Card, type SearchResult } from '../api.ts';
import { Empty, ErrorBox, LivePreview, SearchIcon, useDebounced, useLoad } from '../ui.tsx';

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

/** Every component that has code people may copy. The library is small, so one request covers it. */
function useAllComponents() {
  return useLoad<SearchResult>(() => api('/components', { query: { has_code: true, limit: 50 } }), []);
}

interface Group { slug: string; items: Card[] }
function groupByCategory(items: Card[]): Group[] {
  const m = new Map<string, Card[]>();
  for (const c of items) {
    const k = c.category ?? 'other';
    m.set(k, [...(m.get(k) ?? []), c]);
  }
  return [...m.entries()].map(([slug, list]) => ({ slug, items: list })).sort((a, b) => b.items.length - a.items.length || a.slug.localeCompare(b.slug));
}

export function ComponentCard({ c, label, i = 0 }: { c: Card; label: (s?: string | null) => string; i?: number }) {
  return (
    <li className="ccard" style={{ '--i': i } as CSSProperties}>
      <Link to={`/item/${c.id}`}>
        <LivePreview id={c.id} title={`Preview of ${c.name}`} thumb />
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
      <input type="search" placeholder="Search components, like “pricing” or “footer”" value={value} onChange={(e) => onChange(e.target.value)} aria-label="Search components" autoFocus={autoFocus} />
    </form>
  );
}

export function Home() {
  const label = useCategoryNames();
  const res = useAllComponents();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const items = res.data?.items ?? [];
  const groups = groupByCategory(items);
  return (
    <div className="home">
      <section className="home-hero">
        <h1>Free UI components you can copy as HTML or React.</h1>
        <p className="lead">
          Headers, pricing tables, forms, footers and more. Every component has a live preview at desktop,
          tablet and phone sizes, and says where it came from and under which licence.
        </p>
        <SearchBox value={q} onChange={setQ} onSubmit={() => nav(q.trim() ? `/components?q=${encodeURIComponent(q.trim())}` : '/components')} />
        {res.data && <p className="hero-stats"><b>{res.data.total}</b> components <span>·</span> <b>{groups.length}</b> categories <span>·</span> HTML and React</p>}
      </section>

      <ErrorBox error={res.error} />
      <section className="home-block" aria-labelledby="cats">
        <div className="block-head"><h2 id="cats">Browse by category</h2><Link to="/components">All components →</Link></div>
        {res.loading && !res.data ? <div className="cat-grid sk-cats" role="status" aria-label="Loading">{Array.from({ length: 6 }, (_, i) => <div key={i} className="sk sk-thumb" />)}</div> : (
          <ul className="cat-grid">
            {groups.map((g, i) => (
              <li key={g.slug} className="cat" style={{ '--i': i } as CSSProperties}>
                <Link to={`/components/${g.slug}`}>
                  <LivePreview id={g.items[0]!.id} title={`${label(g.slug)} example`} thumb />
                  <span className="cat-name">{label(g.slug)}</span>
                  <span className="cat-count">{g.items.length} {g.items.length === 1 ? 'component' : 'components'}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {items.length > 0 && (
        <section className="home-block" aria-labelledby="picks">
          <div className="block-head"><h2 id="picks">A few to start with</h2><Link to="/components">See all →</Link></div>
          <ul className="cgrid">{items.slice(0, 6).map((c, i) => <ComponentCard key={c.id} c={c} label={label} i={i} />)}</ul>
        </section>
      )}

      <section className="how" aria-label="How it works">
        <div><b>1. Pick a component</b><span>Look at it on desktop, tablet and phone before you take it.</span></div>
        <div><b>2. Copy the code</b><span>Take plain HTML, or a React component with className and style objects ready.</span></div>
        <div><b>3. Keep the credit</b><span>Each page names the source and licence, so you know what you may do with it.</span></div>
      </section>

      <aside className="agent-band" aria-labelledby="agents">
        <div>
          <p className="eyebrow">For AI agents</p>
          <h2 id="agents">Coding agents can use the same library.</h2>
          <p className="muted">Agents read it through a REST API and an MCP server. They ask for only what they need: one component, its React code, or just its colours.</p>
        </div>
        <div className="buttons">
          <Link className="button" to="/agents">Agent guide</Link>
          <a className="button secondary" href="/llms.txt">llms.txt</a>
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
  const [query, setQuery] = useState(params.get('q') ?? '');
  const q = useDebounced(query.trim());
  // Search goes to the server, which also matches descriptions and tags; browsing filters what is already here.
  const found = useLoad<SearchResult | null>(() => (q ? api('/components', { query: { query: q, has_code: true, limit: 50 } }) : Promise.resolve(null)), [q]);
  const groups = groupByCategory(all.data?.items ?? []);
  const base = q ? (found.data?.items ?? []) : (all.data?.items ?? []);
  const shown = category ? base.filter((c) => c.category === category) : base;
  const setQ = (v: string) => { setQuery(v); setParams(v.trim() ? { q: v.trim() } : {}, { replace: true }); };
  const loading = (all.loading && !all.data) || (q && found.loading && !found.data);
  return (
    <div className="gallery">
      <aside className="gallery-side" aria-label="Categories">
        <div className="nav-label">Categories</div>
        <nav>
          <Link to={`/components${q ? `?q=${encodeURIComponent(q)}` : ''}`} className={!category ? 'on' : ''}>All components <span>{all.data?.total ?? ''}</span></Link>
          {groups.map((g) => (
            <Link key={g.slug} to={`/components/${g.slug}${q ? `?q=${encodeURIComponent(q)}` : ''}`} className={category === g.slug ? 'on' : ''}>
              {label(g.slug)} <span>{g.items.length}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <div className="gallery-main">
        <header className="gallery-head">
          <h1>{category ? label(category) : 'Components'}</h1>
          <p className="lead">{category
            ? `${shown.length} ${shown.length === 1 ? 'component' : 'components'}. Open one to see it at every screen size and copy it as HTML or React.`
            : 'Open any component to see it at desktop, tablet and phone sizes, then copy it as HTML or React.'}</p>
          <SearchBox value={query} onChange={setQ} />
        </header>
        <ErrorBox error={all.error || found.error} />
        {loading ? <div className="cgrid" role="status" aria-label="Loading">{Array.from({ length: 6 }, (_, i) => <div key={i} className="sk sk-thumb" />)}</div>
          : shown.length ? <ul className="cgrid" aria-busy={(q && found.loading) || undefined}>{shown.map((c, i) => <ComponentCard key={c.id} c={c} label={label} i={i} />)}</ul>
          : <Empty>{q ? <>Nothing matches “{q}”{category ? ` in ${label(category)}` : ''}. Try another word{category ? <>, or <Link to={`/components?q=${encodeURIComponent(q)}`}>search all categories</Link></> : ''}.</> : 'No components here yet.'}</Empty>}
      </div>
    </div>
  );
}
