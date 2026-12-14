import { useState } from 'react';
import { api, type SearchResult } from '../api.ts';
import { CardGrid, Empty, ErrorBox, Loading, useDebounced, useLoad } from '../ui.tsx';

export function KnowledgeList({ type, title, intro }: { type: 'pattern' | 'interaction' | 'anti_pattern'; title: string; intro: string }) {
  const [query, setQuery] = useState('');
  const q = useDebounced(query);
  const path = type === 'pattern' ? '/patterns' : type === 'interaction' ? '/interactions' : '/anti-patterns';
  const res = useLoad<SearchResult>(() => api(path, { query: { query: q || undefined, limit: 50 } }), [path, q]);
  return (
    <>
      <h1>{title}</h1>
      <p className="lead">{intro}</p>
      <div className="filters"><input className="search" type="search" placeholder={`Search ${title.toLowerCase()}`} value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" /></div>
      <ErrorBox error={res.error} />
      {res.loading && !res.data ? <Loading /> : res.data && (res.data.items.length ? <CardGrid items={res.data.items} /> : <Empty>None yet.</Empty>)}
    </>
  );
}
