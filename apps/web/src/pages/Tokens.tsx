import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, type SearchResult } from '../api.ts';
import { CardGrid, Empty, ErrorBox, Facts, GridSkeleton, Loading, PageHead, Section, useLoad } from '../ui.tsx';

export function Tokens() {
  const res = useLoad<SearchResult>(() => api('/tokens', { query: { limit: 50 } }), []);
  const [id, setId] = useState('');
  return (
    <>
      <PageHead eyebrow="Library / tokens" title="Design systems and tokens" lead="Colours, type, spacing, radii, shadows, motion and breakpoints observed on approved references." count={res.data?.items.length ?? null} countLabel="token sets" />
      <form className="filters" onSubmit={(e) => { e.preventDefault(); if (id) location.assign(`/tokens/${encodeURIComponent(id.trim())}`); }}>
        <input value={id} onChange={(e) => setId(e.target.value)} placeholder="Open tokens for REF-…, CMP-… or TOK-…" aria-label="Id" />
        <button>Open</button>
      </form>
      <ErrorBox error={res.error} />
      {res.loading && !res.data ? <GridSkeleton /> : res.data && (res.data.items.length ? <CardGrid items={res.data.items} /> : <Empty>No approved token sets yet.</Empty>)}
    </>
  );
}

export function TokenDetail() {
  const { id = '' } = useParams();
  const t = useLoad(() => api(`/tokens/${encodeURIComponent(id)}`, { query: { compact: false } }), [id]);
  if (t.error) return <ErrorBox error={t.error} />;
  if (!t.data) return <Loading />;
  const d = t.data;
  const tokens = d.tokens ?? {};
  const colours: { value: string; count?: number; role?: string }[] = (tokens.colour?.values ?? tokens.colour ?? []).filter?.((c: any) => typeof (c.value ?? c) === 'string') ?? [];
  const { colour: _c, ...rest } = tokens;
  return (
    <>
      <p><Link to="/tokens">← Tokens</Link></p>
      <h1>Tokens {d.reference_id ? `for ${d.reference_id}` : d.id}</h1>
      {d.note && <p className="note">{d.note}</p>}
      {colours.length > 0 && (
        <Section title="Colour" note="Observed values, most used first.">
          <ul className="swatches">{colours.map((c: any, i: number) => { const v = c.value ?? c; return <li key={i}><i style={{ background: v }} /><code>{v}</code>{c.count ? <span className="muted"> ×{c.count}</span> : null}</li>; })}</ul>
        </Section>
      )}
      <Section title="Other tokens"><Facts data={Object.keys(rest).length ? rest : (tokens.colour ? {} : d)} /></Section>
      {d.css && <Section title="CSS custom properties" note="Generated from the observed values; check them against the source before use."><pre className="code">{d.css}</pre></Section>}
    </>
  );
}
