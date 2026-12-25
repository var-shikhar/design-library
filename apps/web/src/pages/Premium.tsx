import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.ts';
import { ErrorBox, useLoad } from '../ui.tsx';

interface Look { v: number; id: string; name: string; kind: string; mode: string; url: string }
interface Pattern { id: string; name: string; idea: string; why: string; count: number }
interface Guide { patterns?: string[]; trigger: string[]; use_for: string; sections: string[]; avoid_when: string; phone_cost: 'light' | 'medium' | 'heavy' }
interface Credit { site?: { name: string; url: string }; reel?: { url: string; by?: string; title?: string }; note: string }
interface TopSite { name: string; url: string; discover_id: string; seen: string; why: string; piece?: string; piece_url?: string | null }
interface Demo { layout_why?: string; credit?: Credit; key: string; title: string; from: string; summary: string; built_with: string[]; interaction: string; url: string; looks?: Look[]; guide?: Guide; inspired?: { site: string; url: string; seen: string; what: string } }
const PHONE: Record<Guide['phone_cost'], string> = { light: 'Light on phones', medium: 'Medium on phones', heavy: 'Heavy on phones' };
interface SiteCard { id: string; name: string; url: string; site: string; style?: { line: string } | null }

/**
 * Premium: UI that does not look like every other AI-made site. Full motion demos of our own, each one
 * live in a sandboxed frame, and real sites to study on their own pages.
 */
export function Premium() {
  const demos = useLoad(() => api<{ items: Demo[]; total?: { pieces: number; looks: number }; sites?: TopSite[]; patterns?: Pattern[] }>('/premium'), []);
  const reel = useLoad(() => api<{ items: SiteCard[]; total: number }>('/discover', { query: { tag: 'showcase-reel', limit: 20 } }), []);
  const [params, setParams] = useSearchParams();
  const pat = params.get('pattern') ?? '';
  const patterns = demos.data?.patterns ?? [];
  const chosen = patterns.find((p) => p.id === pat);
  const shown = (demos.data?.items ?? []).filter((d) => !pat || d.guide?.patterns?.includes(pat));
  const pick = (id: string) => { const n = new URLSearchParams(params); if (id && id !== pat) n.set('pattern', id); else n.delete('pattern'); setParams(n, { replace: true }); };
  const sites = useLoad(() => api<{ items: SiteCard[]; total: number }>('/discover', { query: { motion: true, limit: 12 } }), []);
  return (
    <div className="linkouts premium">
      <header className="gallery-head">
        <p className="eyebrow">Premium</p>
        <h1>UI that does not look like everyone else's</h1>
        <p className="lead">Full motion pieces of our own: WebGL, GSAP and smooth scrolling, with bold type and art direction. Each one rebuilds an idea from a reel, in our own code. Point, drag and scroll inside them.</p>
      </header>
      <section aria-labelledby="pm-demos">
        <h2 id="pm-demos">Motion pieces</h2>
        {demos.data?.total && <p className="muted small">{demos.data.total.pieces} pieces, each in 7 looks: {demos.data.total.looks} designs to choose from. A look re-dresses a piece as another kind of site, with its own brand, words, type, colours and pace. Each piece moves only when you scroll, point, click or drag it.</p>}
        <ErrorBox error={demos.error} />
        {!!patterns.length && (
          <div className="pm-patterns">
            <p className="small"><b>Browse by pattern:</b> the design idea behind each piece.</p>
            <p className="pm-looks" role="group" aria-label="Patterns">
              <button type="button" className={!pat ? 'on' : ''} aria-pressed={!pat} onClick={() => pick('')}>All {demos.data?.items.length}</button>
              {patterns.map((p) => <button key={p.id} type="button" className={pat === p.id ? 'on' : ''} aria-pressed={pat === p.id} title={p.idea} onClick={() => pick(p.id)}>{p.name} {p.count}</button>)}
            </p>
            {chosen && <p className="muted small">{chosen.idea} <b>Why it works:</b> {chosen.why}</p>}
          </div>
        )}
        <ul className="pm-demos">{shown.map((d) => <DemoCard key={d.key} d={d} patterns={patterns} onPattern={pick} />)}</ul>
      </section>
      {!!demos.data?.sites?.length && (
        <section aria-labelledby="pm-top">
          <h2 id="pm-top">Top sites from Discover</h2>
          <p className="muted small">Picked by looking at each site: a look of its own, and content placed with intent. Linked only; we copy nothing. Where we built our own piece from the idea, it is linked too.</p>
          <ul className="pm-sites pm-top">
            {demos.data.sites.map((s) => (
              <li key={s.discover_id}>
                <a href={s.url} target="_blank" rel="noreferrer noopener nofollow"><strong>{s.name}</strong> <span className="muted small">{new URL(s.url).hostname.replace(/^www\./, '')} ↗</span></a>
                <p className="small"><b>Why the layout works:</b> {s.why}</p>
                {s.piece_url && <p className="muted small">Our piece from the idea: <a href={s.piece_url} target="_blank" rel="noopener">{demos.data?.items.find((d) => d.key === s.piece)?.title ?? s.piece} ↗</a></p>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {!!reel.data?.items.length && (
        <section aria-labelledby="pm-reel">
          <h2 id="pm-reel">Sites from the showcase reel</h2>
          <p className="muted small">The real sites behind the reel, to study on their own pages. We link to them; we copy nothing.</p>
          <SiteList items={reel.data.items} />
        </section>
      )}
      <section aria-labelledby="pm-sites">
        <h2 id="pm-sites">Sites with real motion</h2>
        <p className="muted small">{sites.data?.total ?? ''} sites in Discover use 3D, GSAP, Lottie, page transitions or smooth scrolling. <Link to="/discover?motion=1">See them all</Link>.</p>
        <ErrorBox error={sites.error} />
        <SiteList items={sites.data?.items ?? []} />
      </section>
    </div>
  );
}

function SiteList({ items }: { items: SiteCard[] }) {
  return (
    <ul className="pm-sites">
      {items.map((s) => (
        <li key={s.id}>
          <a href={s.url} target="_blank" rel="noreferrer noopener nofollow"><strong>{s.name}</strong> <span className="muted small">{s.site} ↗</span></a>
          {s.style?.line && <p className="muted small">{s.style.line}</p>}
        </li>
      ))}
    </ul>
  );
}

/** One demo, drawn live only while it is on screen, so a page of eleven stays light. */
function DemoCard({ d, patterns = [], onPattern }: { d: Demo; patterns?: Pattern[]; onPattern?: (id: string) => void }) {
  const ref = useRef<HTMLLIElement>(null);
  const [on, setOn] = useState(false);
  const [copied, setCopied] = useState(false);
  const [look, setLook] = useState(0);
  const url = look ? (d.looks?.find((l) => l.v === look)?.url ?? d.url) : d.url;
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) { setOn(true); return; }
    const io = new IntersectionObserver(([e]) => setOn(!!e?.isIntersecting), { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const copy = async () => {
    try {
      const res = await fetch(url);
      await navigator.clipboard.writeText(await res.text());
      setCopied(true); setTimeout(() => setCopied(false), 1800);
    } catch { /* the button stays as it was */ }
  };
  return (
    <li className="pm-demo" ref={ref}>
      <div className="pm-frame">
        {on ? <iframe key={url} src={url} title={d.title} sandbox="allow-scripts" loading="lazy" referrerPolicy="no-referrer" />
          : <div className="pm-wait">{d.title}</div>}
      </div>
      <div className="pm-meta">
        <h3>{d.title}</h3>
        <p className="muted small">{d.summary}</p>
        <p className="pm-tags">{d.built_with.map((b) => <span key={b} className="chip">{b}</span>)}</p>
        {!!d.guide?.patterns?.length && (
          <p className="small pm-pat">Pattern: {d.guide.patterns.map((id, i) => {
            const p = patterns.find((x) => x.id === id);
            return <span key={id}>{i ? ', ' : ''}<button type="button" className="linklike" onClick={() => onPattern?.(id)}>{p?.name ?? id}</button></span>;
          })}</p>
        )}
        {d.guide && (
          <details className="pm-guide">
            <summary>When to use · <span className="muted">{d.interaction}</span></summary>
            <dl>
              <dt>Use for</dt><dd>{d.guide.use_for}</dd>
              {d.layout_why && <><dt>Why the layout works</dt><dd>{d.layout_why}</dd></>}
              <dt>Sections</dt><dd>{d.guide.sections.join(', ')}</dd>
              <dt>Avoid when</dt><dd>{d.guide.avoid_when}</dd>
              <dt>Phone cost</dt><dd className={`pm-cost ${d.guide.phone_cost}`}>{PHONE[d.guide.phone_cost]}</dd>
            </dl>
          </details>
        )}
        {!!d.looks?.length && (
          <p className="pm-looks" role="group" aria-label={`Looks for ${d.title}`}>
            <button type="button" className={look === 0 ? 'on' : ''} aria-pressed={look === 0} onClick={() => setLook(0)}>Original</button>
            {d.looks.map((l) => <button key={l.v} type="button" className={look === l.v ? 'on' : ''} aria-pressed={look === l.v} title={l.kind} onClick={() => setLook(l.v)}>{l.name}</button>)}
          </p>
        )}
        <p className="pm-actions">
          <a className="button" href={url} target="_blank" rel="noopener">Open full screen ↗</a>
          <button type="button" className="secondary" onClick={copy}>{copied ? 'Copied' : 'Copy code'}</button>
        </p>
        {d.credit && (
          <div className="pm-credit">
            <p><b>Idea from:</b>{' '}
              {d.credit.site ? <a href={d.credit.site.url} target="_blank" rel="noopener noreferrer">{d.credit.site.name}: see it in real action ↗</a> : <span>{d.credit.reel ? 'a site the reel does not link' : 'a creator site, to be confirmed'}</span>}
              {d.credit.reel && <> · <a href={d.credit.reel.url} target="_blank" rel="noopener noreferrer">reel{d.credit.reel.by ? ` by @${d.credit.reel.by}` : ''} ↗</a></>}
            </p>
            <p className="muted small">{d.credit.note} Our piece is our own code and works on its own.</p>
          </div>
        )}
      </div>
    </li>
  );
}
