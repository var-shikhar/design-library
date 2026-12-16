import { useState } from 'react';
import { api, type SearchResult } from '../api.ts';
import { CardGrid, Empty, ErrorBox, GridSkeleton, PageHead, SearchIcon, useDebounced, useLoad } from '../ui.tsx';

export function KnowledgeList({ type, title, intro }: { type: 'pattern' | 'interaction' | 'anti_pattern'; title: string; intro: string }) {
  const [query, setQuery] = useState('');
  const q = useDebounced(query);
  const path = type === 'pattern' ? '/patterns' : type === 'interaction' ? '/interactions' : '/anti-patterns';
  const res = useLoad<SearchResult>(() => api(path, { query: { query: q || undefined, limit: 50 } }), [path, q]);
  return (
    <>
      <PageHead eyebrow={`Library / ${title.toLowerCase()}`} title={title} lead={intro} count={res.data?.items.length ?? null} countLabel="entries" />
      <div className="filters"><label className="searchbar"><SearchIcon /><input type="search" placeholder={`Search ${title.toLowerCase()}`} value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" /></label></div>
      <ErrorBox error={res.error} />
      {res.loading && !res.data ? <GridSkeleton /> : res.data && (res.data.items.length ? <CardGrid items={res.data.items} busy={res.loading} /> : <Empty>None yet.</Empty>)}
    </>
  );
}
