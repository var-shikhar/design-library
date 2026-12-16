import { useState } from 'react';
import { api, type SearchResult } from '../api.ts';
import { CardGrid, Empty, ErrorBox, GridSkeleton, PageHead, useLoad } from '../ui.tsx';

export function Components() {
  const [category, setCategory] = useState('');
  const [device, setDevice] = useState('');
  const cats = useLoad(() => api('/taxonomy', { query: { kind: 'component_category' } }), []);
  const res = useLoad<SearchResult>(() => api('/components', { query: { category, device, limit: 50 } }), [category, device]);
  return (
    <>
      <PageHead eyebrow="Library / components" title="Components"
        lead="Each component has its own id, links to its category and source, and shows a live preview drawn from its own code."
        count={res.data?.items.length ?? null} countLabel="shown" />
      <div className="chips-bar" role="group" aria-label="Category">
        <button className={category === '' ? 'chip on' : 'chip'} onClick={() => setCategory('')}>All</button>
        {(cats.data?.items ?? []).map((t: any) => (
          <button key={t.slug} className={category === t.slug ? 'chip on' : 'chip'} onClick={() => setCategory(t.slug)}>{t.label ?? t.name ?? t.slug}</button>
        ))}
      </div>
      <div className="filters">
        <select value={device} onChange={(e) => setDevice(e.target.value)} aria-label="Screen"><option value="">Any screen</option><option value="desktop">Desktop</option><option value="tablet">Tablet</option><option value="mobile">Mobile</option></select>
      </div>
      <ErrorBox error={res.error} />
      {res.loading && !res.data ? <GridSkeleton /> : res.data && (res.data.items.length ? <CardGrid items={res.data.items} busy={res.loading} /> : <Empty>No approved components in this category yet.</Empty>)}
    </>
  );
}
