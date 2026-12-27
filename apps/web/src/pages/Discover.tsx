import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, atLeast, type SearchResult } from '../api.ts';
import { CardGrid, ErrorBox, useLoad } from '../ui.tsx';
import { useSession } from '../session.tsx';
import { Print, SitePrint, useLibrary, WordSearch, type Piece, type Sample } from '../studio.tsx';
import { LinkPrint, type LinkCard } from './LinkOuts.tsx';

const TYPES = [['any', 'Everything'], ['component', 'Components'], ['reference', 'References'], ['pattern', 'Patterns'], ['interaction', 'Interactions'], ['anti_pattern', 'Anti-patterns'], ['token_set', 'Token sets'], ['world', 'Design worlds']] as const;
const IDEAS = ['calm pricing section', 'festival line-up', 'product page that spins', 'restaurant menu', 'team page', 'dark portfolio'];

/** Discover needs every word to match, so a longer request that finds nothing is tried again with its longest word. */
async function liveSites(q: string) {
  const ask = (query: string) => api<{ items: LinkCard[]; total: number }>('/discover', { query: { query, limit: 8 } }).then((r) => ({ ...r, asked: query }));
  const all = await ask(q);
  const word = q.split(/\s+/).sort((a, b) => b.length - a.length)[0]!;
  return all.total || word === q ? all : ask(word);
}

/** Search: one box over everything in the studio. The designs of our own come first, then whole sites, live sites and the written notes. */
export function Discover() {
  const { user } = useSession();
  const { data: lib } = useLibrary();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const setQ = (v: string) => { const n = new URLSearchParams(params); if (v) n.set('q', v); else n.delete('q'); setParams(n, { replace: true }); };
  const [type, setType] = useState('any');
  const [world, setWorld] = useState('');
  const [industry, setIndustry] = useState('');
  const [category, setCategory] = useState('');
  const [unapproved, setUnapproved] = useState(false);
  useEffect(() => { document.getElementById('main')?.querySelector('input')?.focus({ preventScroll: true }); }, []);
  const terms = useLoad(() => Promise.all([api('/worlds'), api('/taxonomy', { query: { kind: 'industry' } }), api('/taxonomy', { query: { kind: 'component_category' } })]), []);
  const ours = useLoad(() => (q ? api<{ items: { key: string; weak?: boolean }[]; total: number }>('/premium', { query: { need: q, limit: 8 } }) : Promise.resolve(null)), [q]);
  const sites = useLoad(() => (q ? api<{ items: Sample[] }>('/premium/samples', { query: { industry: q } }) : Promise.resolve(null)), [q]);
  const links = useLoad(() => (q ? liveSites(q) : Promise.resolve(null)), [q]);
  const filtered = type !== 'any' || !!world || !!industry || !!category || unapproved;
  const notes = useLoad<SearchResult | null>(() => (q || filtered ? api('/search', { query: { query: q || undefined, reference_type: type, design_world: world, industry, category, limit: 24, compact: false, include_unapproved: unapproved || undefined } }) : Promise.resolve(null)), [q, type, world, industry, category, unapproved]);
  const [worlds, industries, categories] = terms.data ?? [{ items: [] }, { items: [] }, { items: [] }];
  // Discover's own cards are shown as live sites above, so the notes leave them out.
  const written = (notes.data?.items ?? []).filter((c) => type === 'reference' || !(c.type === 'reference' && /^A website featured on/.test(c.description ?? '')));
  const pieces = (ours.data?.items ?? []).filter((k) => !k.weak).map((k) => lib?.byKey.get(k.key)).filter((d): d is Piece => !!d);
  const whole = (sites.data?.items ?? []).slice(0, 3);
  const busy = !!q && (ours.loading || links.loading || notes.loading);
  const none = !!q && !busy && !pieces.length && !whole.length && !links.data?.items.length && !written.length;
  return (
    <div className="studio find">
      <header className="page-top"><h1>Search the studio</h1></header>
      <WordSearch value={q} onChange={setQ} label="Search everything" placeholder="What are you looking for?" />
      {!q && <p className="tries">Try {IDEAS.map((i) => <button key={i} type="button" className="link" onClick={() => setQ(i)}>{i}</button>)}</p>}
      <p className="visually-hidden" role="status">{busy ? 'Searching' : q ? `${pieces.length} designs, ${links.data?.total ?? 0} live sites` : ''}</p>
      <ErrorBox error={ours.error ?? links.error ?? notes.error} />
      {busy && !pieces.length && !whole.length && <p aria-hidden="true">Looking…</p>}
      {none && <p className="nothing">Nothing in the studio matches “{q}”. Try fewer or plainer words, or <Link to="/premium">walk along the wall</Link>.</p>}
      {pieces.length > 0 && (
        <section aria-labelledby="f-ours"><div className="head"><h2 id="f-ours">Designs of our own</h2><Link to={`/premium?q=${encodeURIComponent(q)}`}>{ours.data!.total > pieces.length ? `All ${ours.data!.total} on the wall` : 'See them on the wall'}</Link></div>
          <div className="contact contact-4">{pieces.map((d) => <Print key={d.key} d={d} />)}</div></section>
      )}
      {whole.length > 0 && (
        <section aria-labelledby="f-sites"><div className="head"><h2 id="f-sites">Whole sites</h2><Link to="/sample-sites">All sample sites</Link></div>
          <div className="contact contact-4">{whole.map((s) => <SitePrint key={s.id} s={s} sizes="320px" />)}</div></section>
      )}
      {!!links.data?.items.length && (
        <section aria-labelledby="f-links"><div className="head"><h2 id="f-links">Live sites{links.data.asked !== q && ` for “${links.data.asked}”`}</h2><Link to={`/discover?q=${encodeURIComponent(links.data.asked)}`}>{links.data.total > links.data.items.length ? `All ${links.data.total.toLocaleString('en')} in Discover` : 'Open in Discover'}</Link></div>
          <div className="contact contact-4">{links.data.items.map((c) => <LinkPrint key={c.id} c={c} />)}</div></section>
      )}
      <section aria-labelledby="f-notes">
        <div className="head"><h2 id="f-notes">Notes and references</h2></div>
        <details className="narrow-notes" open={filtered || undefined}>
          <summary>Narrow the notes</summary>
          <div className="filters">
            <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Type">{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <select value={world} onChange={(e) => setWorld(e.target.value)} aria-label="Design world"><option value="">Any world</option>{worlds.items.map((w: any) => <option key={w.slug} value={w.slug}>{w.name}</option>)}</select>
            <select value={industry} onChange={(e) => setIndustry(e.target.value)} aria-label="Industry"><option value="">Any industry</option>{industries.items.map((t: any) => <option key={t.slug} value={t.slug}>{t.label ?? t.name ?? t.slug}</option>)}</select>
            <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category"><option value="">Any category</option>{categories.items.map((t: any) => <option key={t.slug} value={t.slug}>{t.label ?? t.name ?? t.slug}</option>)}</select>
            {atLeast(user, 'curator') && <label className="inline"><input type="checkbox" checked={unapproved} onChange={(e) => setUnapproved(e.target.checked)} /> include unreviewed</label>}
          </div>
        </details>
        {written.length ? <CardGrid items={written} busy={notes.loading} />
          : <p className="head-note">{q || filtered ? 'No written notes match.' : <>Written guidance to read: <Link to="/patterns">patterns</Link>, <Link to="/interactions">interactions</Link>, <Link to="/worlds">design worlds</Link>, <Link to="/tokens">tokens</Link> and <Link to="/anti-patterns">what to avoid</Link>.</>}</p>}
      </section>
    </div>
  );
}
