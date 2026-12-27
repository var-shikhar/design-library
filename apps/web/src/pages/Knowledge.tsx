import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Out, posterOf, useLibrary } from '../studio.tsx';
import { api, type SearchResult } from '../api.ts';
import { CardGrid, Empty, ErrorBox, GridSkeleton, PageHead, SearchIcon, useDebounced, useLoad } from '../ui.tsx';

export function KnowledgeList({ type, title, intro, level }: { type: 'pattern' | 'interaction' | 'anti_pattern'; title: string; intro: string; level?: 1 | 2 }) {
  const [query, setQuery] = useState('');
  const q = useDebounced(query);
  const path = type === 'pattern' ? '/patterns' : type === 'interaction' ? '/interactions' : '/anti-patterns';
  const res = useLoad<SearchResult>(() => api(path, { query: { query: q || undefined, limit: 50 } }), [path, q]);
  return (
    <>
      <PageHead eyebrow={`Library / ${title.toLowerCase()}`} title={title} level={level} lead={intro} count={res.data?.items.length ?? null} countLabel="entries" />
      <div className="filters"><label className="searchbar"><SearchIcon /><input type="search" placeholder={`Search ${title.toLowerCase()}`} value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" /></label></div>
      <ErrorBox error={res.error} />
      {res.loading && !res.data ? <GridSkeleton /> : res.data && (res.data.items.length ? <CardGrid items={res.data.items} busy={res.loading} /> : <Empty>None yet.</Empty>)}
    </>
  );
}

/** The ideas behind the wall: each Premium pattern in a line, with three designs that use it, then the written pattern notes. */
export function Ideas() {
  const { data: lib, error } = useLibrary();
  return (
    <div className="studio">
      <header className="page-top"><h1>Design ideas</h1><p>The ideas that make the designs on the wall work. Pick the idea first, then see who uses it.</p></header>
      <ErrorBox error={error} />
      <ul className="ideas">
        {(lib?.patterns ?? []).map((p) => {
          const using = lib!.items.filter((d) => d.guide?.patterns?.includes(p.id)).sort((a, b) => a.guide!.patterns!.indexOf(p.id) - b.guide!.patterns!.indexOf(p.id));
          return (
            <li key={p.id}>
              <div><h2><Link to={`/premium?pattern=${p.id}`}>{p.name}</Link></h2><p>{p.idea}</p><p className="ideas-why">{p.why}</p></div>
              <Link className="ideas-prints" to={`/premium?pattern=${p.id}`} aria-label={`See the ${p.count} designs that use ${p.name}`}>{using.slice(0, 3).map((d) => <img key={d.key} src={posterOf(d)} alt="" width={800} height={500} loading="lazy" />)}<span>{p.count} designs</span></Link>
            </li>
          );
        })}
      </ul>
      {!!lib?.sites.length && (
        <section className="picks-row" aria-labelledby="top-sites">
          <div className="head"><h2 id="top-sites">Real sites, studied closely</h2><Link to="/discover">Open Discover</Link></div>
          <p className="head-note">Why their layouts work, and the piece we made from the idea.</p>
          <div className="studied">
            {lib.sites.map((t) => {
              const p = t.piece ? lib.byKey.get(t.piece) : undefined;
              return (
                <div key={t.discover_id}>
                  <h3><a href={t.url} target="_blank" rel="noreferrer noopener nofollow">{t.name}<Out /></a></h3>
                  <p>{t.why}</p>
                  {p && <Link to={`/premium/${p.key}`} className="studied-piece"><img src={posterOf(p)} alt="" width={160} height={100} loading="lazy" /><span>Our piece from the idea: {p.title}</span></Link>}
                </div>
              );
            })}
          </div>
        </section>
      )}
      <section className="notes-below"><KnowledgeList type="pattern" title="Written patterns" intro="Reusable arrangements that solve a common layout or flow problem, as short notes." level={2} /></section>
    </div>
  );
}
