import { useState } from 'react';
import { api, type SearchResult } from '../api.ts';
import { CardGrid, Empty, ErrorBox, Loading, useDebounced, useLoad } from '../ui.tsx';
import { useSession } from '../session.tsx';
import { atLeast } from '../api.ts';

const TYPES = [['any', 'Everything'], ['component', 'Components'], ['reference', 'References'], ['pattern', 'Patterns'], ['interaction', 'Interactions'], ['anti_pattern', 'Anti-patterns'], ['token_set', 'Token sets'], ['world', 'Design worlds']] as const;

export function Discover() {
  const { user } = useSession();
  const [query, setQuery] = useState('');
  const [type, setType] = useState('any');
  const [world, setWorld] = useState('');
  const [industry, setIndustry] = useState('');
  const [category, setCategory] = useState('');
  const [unapproved, setUnapproved] = useState(false);
  const q = useDebounced(query);
  const terms = useLoad(() => Promise.all([api('/worlds'), api('/taxonomy', { query: { kind: 'industry' } }), api('/taxonomy', { query: { kind: 'component_category' } })]), []);
  const res = useLoad<SearchResult>(() => api('/search', { query: { query: q || undefined, reference_type: type, design_world: world, industry, category, limit: 48, compact: false, include_unapproved: unapproved || undefined } }), [q, type, world, industry, category, unapproved]);
  const [worlds, industries, categories] = terms.data ?? [{ items: [] }, { items: [] }, { items: [] }];
  return (
    <>
      <h1>Discover</h1>
      <p className="lead">Search human-reviewed design references. Agents get the same results through the API and MCP tools.</p>
      <div className="filters">
        <input className="search" type="search" placeholder="Try “editorial hero for an architecture studio”" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" />
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Type">{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <select value={world} onChange={(e) => setWorld(e.target.value)} aria-label="Design world"><option value="">Any world</option>{worlds.items.map((w: any) => <option key={w.slug} value={w.slug}>{w.name}</option>)}</select>
        <select value={industry} onChange={(e) => setIndustry(e.target.value)} aria-label="Industry"><option value="">Any industry</option>{industries.items.map((t: any) => <option key={t.slug} value={t.slug}>{t.label ?? t.name ?? t.slug}</option>)}</select>
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category"><option value="">Any category</option>{categories.items.map((t: any) => <option key={t.slug} value={t.slug}>{t.label ?? t.name ?? t.slug}</option>)}</select>
        {atLeast(user, 'curator') && <label className="inline"><input type="checkbox" checked={unapproved} onChange={(e) => setUnapproved(e.target.checked)} /> include unreviewed</label>}
      </div>
      <ErrorBox error={res.error} />
      {res.loading && !res.data ? <Loading /> : res.data && (
        <>
          <p className="muted">{res.data.total} result{res.data.total === 1 ? '' : 's'}{res.data.approved_only ? ', approved items only' : ''}</p>
          {res.data.items.length ? <CardGrid items={res.data.items} /> : <Empty>Nothing matches yet. Try fewer words or clear a filter.</Empty>}
        </>
      )}
    </>
  );
}
