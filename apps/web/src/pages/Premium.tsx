import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.ts';
import { ErrorBox, useLoad } from '../ui.tsx';

interface Look { v: number; id: string; name: string; kind: string; mode: string; url: string }
interface Pattern { id: string; name: string; idea: string; why: string; count: number }
interface UiType { id: string; name: string; what: string; count: number }
interface Guide { patterns?: string[]; trigger: string[]; use_for: string; sections: string[]; avoid_when: string; phone_cost: 'light' | 'medium' | 'heavy' }
interface Credit { site?: { name: string; url: string }; reel?: { url: string; by?: string; title?: string }; note: string }
interface TopSite { name: string; url: string; discover_id: string; seen: string; why: string; piece?: string; piece_url?: string | null }
interface Demo { motion?: Motion; types?: string[]; steps?: string[]; frames?: string[]; layout_why?: string; credit?: Credit; key: string; title: string; from: string; summary: string; built_with: string[]; interaction: string; url: string; looks?: Look[]; guide?: Guide; inspired?: { site: string; url: string; seen: string; what: string } }
const PHONE: Record<Guide['phone_cost'], string> = { light: 'Light on phones', medium: 'Medium on phones', heavy: 'Heavy on phones' };
interface SiteCard { id: string; name: string; url: string; site: string; style?: { line: string } | null }
type Motion = 'calm' | 'moderate' | 'bold';
interface MotionLevel { id: Motion; name: string; what: string; suits: string[]; count: number }
interface Sample { id: string; title: string; industry: string; motion_level: Motion; visitor_goal: string; pieces_used: string[]; url: string; thumb: string | null }

/** The section chips: a short list of page parts, each matching the sections named in a piece's guide. */
const SECTIONS: { id: string; label: string; match: string[] }[] = [
  { id: 'hero', label: 'Hero', match: ['hero', 'intro', 'landing page', 'background', 'feature banner'] },
  { id: 'pricing', label: 'Pricing', match: ['pricing', 'plans', 'comparison'] },
  { id: 'testimonials', label: 'Testimonials', match: ['testimonials', 'social proof', 'reviews', 'logos', 'clients'] },
  { id: 'projects', label: 'Project list', match: ['project', 'portfolio', 'work', 'case stud'] },
  { id: 'story', label: 'Story', match: ['story', 'tour', 'process', 'report', 'features', 'reveal'] },
  { id: 'product', label: 'Product', match: ['product', 'variants', 'catalogue', 'lookbook'] },
  { id: 'menu', label: 'Menu', match: ['menu', 'navigation', 'index', 'footer links'] },
  { id: 'contact', label: 'Contact', match: ['contact', 'form', 'newsletter', 'locations'] },
  { id: 'footer', label: 'Footer', match: ['footer', 'divider'] },
  { id: 'gallery', label: 'Gallery', match: ['gallery', 'archive', 'lookbook', 'catalogue'] },
];
const inSection = (d: Demo, id: string) => { const s = SECTIONS.find((x) => x.id === id); return !s || !!d.guide?.sections.some((g) => s.match.some((m) => g.includes(m))); };

/** Copy text fetched from a URL. Hands the clipboard a pending blob where it can, so Safari keeps the click's permission. */
async function copyFrom(url: string) {
  const load = fetch(url).then(async (r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); });
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': load.then((t) => new Blob([t], { type: 'text/plain' })) })]); return; } catch { /* fall back below */ }
  }
  await navigator.clipboard.writeText(await load);
}

/**
 * Premium: UI that does not look like every other AI-made site. Full motion demos of our own, each one
 * live in a sandboxed frame, and real sites to study on their own pages.
 */
export function Premium() {
  const demos = useLoad(() => api<{ items: Demo[]; total?: { pieces: number; looks: number }; sites?: TopSite[]; patterns?: Pattern[]; types?: UiType[]; motion?: MotionLevel[]; samples?: Sample[] }>('/premium'), []);
  const reel = useLoad(() => api<{ items: SiteCard[]; total: number }>('/discover', { query: { tag: 'showcase-reel', limit: 20 } }), []);
  const [params, setParams] = useSearchParams();
  const pat = params.get('pattern') ?? '';
  const patterns = demos.data?.patterns ?? [];
  const chosen = patterns.find((p) => p.id === pat);
  const q = params.get('q') ?? '';
  const sec = params.get('section') ?? '';
  const typ = params.get('type') ?? '';
  const mot = params.get('motion') ?? '';
  const motions = (demos.data?.motion ?? []).filter((m) => m.count > 0);
  const chosenMotion = motions.find((m) => m.id === mot);
  const samples = demos.data?.samples ?? [];
  const types = (demos.data?.types ?? []).filter((t) => t.count > 0);
  const chosenType = types.find((t) => t.id === typ);
  const [text, setText] = useState(q);
  const [ranked, setRanked] = useState<string[] | null>(null);
  const [searchError, setSearchError] = useState<Error | null>(null);
  const setParam = (k: string, v: string) => { const n = new URLSearchParams(params); if (v) n.set(k, v); else n.delete(k); setParams(n, { replace: true }); };
  // Typing waits a moment before it searches, and the words go in the URL (?q=) so a search can be shared.
  useEffect(() => { if (text.trim() === q) return; const t = setTimeout(() => setParam('q', text.trim()), 300); return () => clearTimeout(t); }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setText((t) => (t.trim() === q ? t : q)); }, [q]);
  useEffect(() => {
    if (!q) { setRanked(null); setSearchError(null); return; }
    let live = true;
    api<{ items: { key: string }[] }>('/premium', { query: { need: q, limit: 100 } })
      .then((r) => { if (live) { setRanked(r.items.map((it) => it.key)); setSearchError(null); } })
      .catch((e) => { if (live) setSearchError(e as Error); });
    return () => { live = false; };
  }, [q]);
  const all = demos.data?.items ?? [];
  // Search ranks (best first), then the type, the pattern and the section narrow it down; they all combine.
  const searched = ranked ? ranked.map((k) => all.find((d) => d.key === k)).filter((d): d is Demo => !!d) : all;
  const fType = (d: Demo) => !typ || !!d.types?.includes(typ);
  const fPat = (d: Demo) => !pat || !!d.guide?.patterns?.includes(pat);
  const fSec = (d: Demo) => !sec || inSection(d, sec);
  const fMot = (d: Demo) => !mot || d.motion === mot;
  const shown = searched.filter((d) => fType(d) && fPat(d) && fSec(d) && fMot(d));
  // Each chip row counts what the other filters leave, so a count is what you get by pressing it.
  const forSections = searched.filter((d) => fType(d) && fPat(d) && fMot(d));
  const forPatterns = searched.filter((d) => fType(d) && fSec(d) && fMot(d));
  const forTypes = searched.filter((d) => fPat(d) && fSec(d) && fMot(d));
  const forMotions = searched.filter((d) => fType(d) && fPat(d) && fSec(d));
  const pick = (id: string) => setParam('pattern', id && id !== pat ? id : '');
  const pickSection = (id: string) => setParam('section', id && id !== sec ? id : '');
  const pickType = (id: string) => setParam('type', id && id !== typ ? id : '');
  const pickMotion = (id: string) => setParam('motion', id && id !== mot ? id : '');
  const titleOf = (key: string) => all.find((d) => d.key === key)?.title ?? key;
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
        <form className="pm-search" role="search" onSubmit={(e) => { e.preventDefault(); setParam('q', text.trim()); }}>
          <label htmlFor="pm-q">Search Premium</label>
          <input id="pm-q" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search by need, e.g. calm pricing section" autoComplete="off" />
          {q && <button type="button" className="secondary" onClick={() => { setText(''); setParam('q', ''); }}>Clear</button>}
        </form>
        <ErrorBox error={searchError} />
        {!!motions.length && (
          <div className="pm-patterns">
            <p className="small"><b>Motion level:</b> match it to the business. A law firm wants calm; a pub can be bold.</p>
            <p className="pm-looks" role="group" aria-label="Motion levels">
              <button type="button" className={!mot ? 'on' : ''} aria-pressed={!mot} onClick={() => pickMotion('')}>All {forMotions.length}</button>
              {motions.map((m) => <button key={m.id} type="button" className={mot === m.id ? 'on' : ''} aria-pressed={mot === m.id} title={m.what} onClick={() => pickMotion(m.id)}>{m.name} {forMotions.filter((d) => d.motion === m.id).length}</button>)}
            </p>
            {chosenMotion && <p className="muted small">{chosenMotion.what} <b>Suits:</b> {chosenMotion.suits.join(', ')}.</p>}
          </div>
        )}
        {!!types.length && (
          <div className="pm-patterns">
            <p className="small"><b>Browse by type:</b> what kind of UI a piece is.</p>
            <p className="pm-looks" role="group" aria-label="Types">
              <button type="button" className={!typ ? 'on' : ''} aria-pressed={!typ} onClick={() => pickType('')}>All {forTypes.length}</button>
              {types.map((t) => <button key={t.id} type="button" className={typ === t.id ? 'on' : ''} aria-pressed={typ === t.id} title={t.what} onClick={() => pickType(t.id)}>{t.name} {forTypes.filter((d) => d.types?.includes(t.id)).length}</button>)}
            </p>
            {chosenType && <p className="muted small">{chosenType.what}</p>}
          </div>
        )}
        {!!all.length && (
          <div className="pm-patterns">
            <p className="small"><b>Browse by section:</b> the part of the page a piece is made for.</p>
            <p className="pm-looks" role="group" aria-label="Sections">
              <button type="button" className={!sec ? 'on' : ''} aria-pressed={!sec} onClick={() => pickSection('')}>All {forSections.length}</button>
              {SECTIONS.map((s) => <button key={s.id} type="button" className={sec === s.id ? 'on' : ''} aria-pressed={sec === s.id} onClick={() => pickSection(s.id)}>{s.label} {forSections.filter((d) => inSection(d, s.id)).length}</button>)}
            </p>
          </div>
        )}
        {!!patterns.length && (
          <div className="pm-patterns">
            <p className="small"><b>Browse by pattern:</b> the design idea behind each piece.</p>
            <p className="pm-looks" role="group" aria-label="Patterns">
              <button type="button" className={!pat ? 'on' : ''} aria-pressed={!pat} onClick={() => pick('')}>All {forPatterns.length}</button>
              {patterns.map((p) => <button key={p.id} type="button" className={pat === p.id ? 'on' : ''} aria-pressed={pat === p.id} title={p.idea} onClick={() => pick(p.id)}>{p.name} {forPatterns.filter((d) => d.guide?.patterns?.includes(p.id)).length}</button>)}
            </p>
            {chosen && <p className="muted small">{chosen.idea} <b>Why it works:</b> {chosen.why}</p>}
          </div>
        )}
        {(q || pat || sec || typ || mot) && all.length > 0 && (
          <p className="muted small" aria-live="polite">{shown.length ? `${shown.length} of ${all.length} pieces${q ? `, best match first for "${q}"` : ''}.` : 'No piece fits all of these. Try other words, or clear a filter.'}</p>
        )}
        <ul className="pm-demos">{shown.map((d) => <DemoCard key={d.key} d={d} patterns={patterns} onPattern={pick} types={types} onType={pickType} />)}</ul>
      </section>
      {!!samples.length && (
        <section aria-labelledby="pm-samples">
          <h2 id="pm-samples">Sample sites</h2>
          <p className="muted small">Whole example websites by industry, built from the pieces above. Each shows which motion level suits that kind of business, which pieces it uses and which sections stay plain.</p>
          <ul className="pm-samples">
            {samples.map((s) => (
              <li key={s.id} className="pm-sample">
                <a className="pm-sample-thumb" href={s.url} target="_blank" rel="noopener">
                  {s.thumb ? <img src={s.thumb} alt={`${s.title}, first screen`} loading="lazy" width={480} height={300} /> : <span>{s.title}</span>}
                </a>
                <h3>{s.title}</h3>
                <p className="small"><span className="chip">{s.industry}</span> <span className={`chip pm-motion ${s.motion_level}`}>{s.motion_level}</span></p>
                <p className="muted small"><b>Visitor goal:</b> {s.visitor_goal}</p>
                {!!s.pieces_used.length && (
                  <p className="small"><b>Pieces used:</b> {s.pieces_used.map((k, i) => <span key={k}>{i ? ', ' : ''}<a href={`/demos/${k}.html`} target="_blank" rel="noopener">{titleOf(k)}</a></span>)}</p>
                )}
                <p className="pm-actions"><a className="button" href={s.url} target="_blank" rel="noopener">Open the sample ↗</a></p>
              </li>
            ))}
          </ul>
        </section>
      )}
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
function DemoCard({ d, patterns = [], onPattern, types = [], onType }: { d: Demo; patterns?: Pattern[]; onPattern?: (id: string) => void; types?: UiType[]; onType?: (id: string) => void }) {
  const ref = useRef<HTMLLIElement>(null);
  const [on, setOn] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedAi, setCopiedAi] = useState(false);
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
  const copyAi = async () => {
    try {
      await copyFrom(`/api/v1/premium/${encodeURIComponent(d.key)}/context`);
      setCopiedAi(true); setTimeout(() => setCopiedAi(false), 1800);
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
        <p className="pm-tags">{d.motion && <span className={`chip pm-motion ${d.motion}`} title="Motion level: match it to the business">{d.motion}</span>}{d.built_with.map((b) => <span key={b} className="chip">{b}</span>)}</p>
        {!!d.types?.length && (
          <p className="small pm-pat">Type: {d.types.map((id, i) => (
            <span key={id}>{i ? ', ' : ''}<button type="button" className="linklike" onClick={() => onType?.(id)}>{types.find((t) => t.id === id)?.name ?? id}</button></span>
          ))}</p>
        )}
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
        {!!d.steps?.length && (
          <details className="pm-guide pm-steps">
            <summary>What happens</summary>
            {!!d.frames?.length && (
              <div className="pm-frames">
                {d.frames.map((f, i) => <img key={f} src={f} alt={`${d.title}, frame ${i + 1} of ${d.frames!.length}`} loading="lazy" width={160} height={100} />)}
              </div>
            )}
            <ol>{d.steps.map((s) => <li key={s}>{s}</li>)}</ol>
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
          <button type="button" className="secondary" onClick={copyAi} title="Copies a Markdown brief for a coding agent: guide, patterns, steps, credit and the code">{copiedAi ? 'Copied' : 'Copy for AI'}</button>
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
