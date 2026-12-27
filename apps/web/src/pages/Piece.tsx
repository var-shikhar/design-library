import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ErrorBox } from '../ui.tsx';
import { CreditLine, Out, posterOf, Print, sectionPhrase, SitePrint, strip, useLibrary, WallSkeleton, type Library, type Piece as PieceT } from '../studio.tsx';

const PHONE = { light: 'Light on phones', medium: 'Medium on phones', heavy: 'Heavy on phones' } as const;

/** Copy text fetched from a URL. Hands the clipboard a pending blob where it can, so Safari keeps the click's permission. */
async function copyFrom(url: string) {
  const load = fetch(url).then(async (r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); });
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': load.then((t) => new Blob([t], { type: 'text/plain' })) })]); return; } catch { /* fall back below */ }
  }
  await navigator.clipboard.writeText(await load);
}
function CopyButton({ from, children, title, primary }: { from: string; children: string; title?: string; primary?: boolean }) {
  const [state, setState] = useState<'' | 'done' | 'failed'>('');
  const go = async () => { try { await copyFrom(from); setState('done'); } catch { setState('failed'); } setTimeout(() => setState(''), 2200); };
  return <button type="button" className={primary ? undefined : 'secondary'} title={title} onClick={go}><span aria-live="polite">{state === 'done' ? 'Copied' : state === 'failed' ? 'Could not copy' : children}</span></button>;
}

/**
 * One piece on the workbench: the design itself, live and large, with its looks, the code and whose idea it was beside
 * it. How it works and when to use it follow below, for those who want them.
 */
export function Piece() {
  const { key = '' } = useParams();
  const { data: lib, error } = useLibrary();
  if (error) return <ErrorBox error={error} />;
  if (!lib) return <WallSkeleton />;
  const d = lib.byKey.get(key);
  if (!d) return <div className="nothing"><h1>That design is not on the wall.</h1><p><Link to="/premium">See all the designs</Link></p></div>;
  return <Bench key={d.key} d={d} lib={lib} />;
}

function Bench({ d, lib }: { d: PieceT; lib: Library }) {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const look = Number(params.get('look')) || 0;
  const chosen = d.looks?.find((l) => l.v === look);
  const url = chosen?.url ?? d.url;
  // On a phone a live design would swallow the scroll, so it starts as a picture and plays when asked.
  const [live, setLive] = useState(() => !matchMedia('(hover: none), (max-width: 760px)').matches);
  useEffect(() => { document.title = `${d.title}: Design Library`; return () => { document.title = TITLE; }; }, [d.title]);
  const order = useMemo(() => { try { const w = sessionStorage.getItem('studio-wall')?.split(' ').filter((k) => lib.byKey.has(k)); if (w?.includes(d.key)) return w; } catch { /* storage may be blocked */ } return lib.items.map((x) => x.key); }, [lib, d.key]);
  const at = order.indexOf(d.key);
  const [prev, next] = [lib.byKey.get(order[at - 1] ?? ''), lib.byKey.get(order[at + 1] ?? '')];
  const near = useMemo(() => alike(d, lib), [d, lib]);
  const sites = lib.samples.filter((s) => s.pieces_used.includes(d.key));
  const names = (ids: string[] | undefined, list: { id: string; name: string }[], param: string) => (ids ?? []).map((id) => { const n = list.find((x) => x.id === id); return n && <Link key={id} to={`/premium?${param}=${id}`}>{n.name}</Link>; });
  const sections = lib.sections.filter((s) => s.pieces.includes(d.key));
  const pick = (v: number) => { const n = new URLSearchParams(params); if (v) n.set('look', String(v)); else n.delete('look'); setParams(n, { replace: true, preventScrollReset: true }); };
  return (
    <article className="bench">
      <nav className="bench-nav" aria-label="Designs">
        <Link to="/premium" onClick={(e) => { if (history.state?.idx > 0) { e.preventDefault(); nav(-1); } }}>← Back to the wall</Link>
        <span>
          {prev && <Link to={`/premium/${prev.key}`} rel="prev" replace aria-label={`Previous: ${prev.title}`}>← <span>{prev.title}</span></Link>}
          {next && <Link to={`/premium/${next.key}`} rel="next" replace aria-label={`Next: ${next.title}`}><span>{next.title}</span> →</Link>}
        </span>
      </nav>

      <div className="bench-top">
        <div className={live ? 'stage is-live' : 'stage'}>
          {live
            ? <iframe key={url} src={url} title={`${d.title}, live`} sandbox="allow-scripts" referrerPolicy="no-referrer" style={{ backgroundImage: `url(${posterOf(d)})` }} />
            : <><img src={posterOf(d)} alt={`${d.title}: ${d.summary}`} width={1600} height={1000} /><button type="button" className="stage-play" onClick={() => setLive(true)}>Try it here</button></>}
        </div>

        <div className="spec">
          <h1>{d.title}</h1>
          <p className="spec-sum">{d.summary}</p>
          <div className="spec-do">
            <CopyButton primary from={`/api/v1/premium/${encodeURIComponent(d.key)}/context`} title="A Markdown brief for a coding agent: guide, steps, credit and the code">Copy for AI</CopyButton>
            <CopyButton from={url}>Copy code</CopyButton>
            <a className="button secondary" href={url} target="_blank" rel="noopener">Full screen<Out /></a>
          </div>
          {!!d.looks?.length && (
            <fieldset className="looks">
              <legend>Seven looks <span>{chosen ? chosen.kind : 'as first drawn'}</span></legend>
              <button type="button" className="look look-first" aria-pressed={!look} onClick={() => pick(0)}><b style={{ backgroundImage: `url(${posterOf(d)})` }} /><span>Original</span></button>
              {d.looks.map((l) => (
                <button key={l.v} type="button" className="look" aria-pressed={look === l.v} title={l.kind} onClick={() => pick(l.v)}>
                  <b style={{ background: l.palette?.bg, color: l.palette?.fg, fontFamily: l.font ? `'${l.font}', var(--sans)` : undefined }}>Aa<i style={{ background: l.palette?.accent }} /></b><span>{l.name}</span>
                </button>
              ))}
            </fieldset>
          )}
          <div className="spec-credit">
            <p><CreditLine credit={d.credit} /></p>
            {d.credit?.site && d.credit.reel && <p>Seen in <a href={d.credit.reel.url} target="_blank" rel="noopener noreferrer">a reel{d.credit.reel.by ? ` by @${d.credit.reel.by}` : ''}<Out /></a></p>}
            {d.credit?.note && <details><summary>What we took from it</summary><p>{d.credit.note} Our piece is our own code and works on its own.</p></details>}
          </div>
        </div>
      </div>

      <section className="use" aria-labelledby="use">
        <h2 id="use">When to use it</h2>
        <dl className="use-main">
          {d.guide && <div><dt>Good for</dt><dd>{d.guide.use_for}</dd></div>}
          {d.guide && <div><dt>Leave it when</dt><dd>{d.guide.avoid_when}</dd></div>}
          {d.layout_why && <div><dt>Why the layout works</dt><dd>{d.layout_why}</dd></div>}
        </dl>
        <dl>
          <div><dt>Motion</dt><dd>{d.motion && <Link to={`/premium?motion=${d.motion}`}>{d.motion[0]!.toUpperCase() + d.motion.slice(1)}</Link>}<small>{d.interaction}</small></dd></div>
          <div><dt>Fits as</dt><dd className="links">{sections.map((s) => <Link key={s.id} to={`/premium?section=${s.id}`}>{s.name}</Link>)}</dd></div>
          <div><dt>Kind of UI</dt><dd className="links">{names(d.types, lib.types, 'type')}</dd></div>
          <div><dt>Design idea</dt><dd className="links">{names(d.guide?.patterns, lib.patterns, 'pattern')}</dd></div>
          <div><dt>Built with</dt><dd>{d.built_with.join(', ')}{d.guide && <small>{PHONE[d.guide.phone_cost]}</small>}</dd></div>
        </dl>
      </section>

      {!!d.steps?.length && (
        <section className="happens" aria-labelledby="happens">
          <h2 id="happens">What happens</h2>
          <div className="reel">{strip(d).map((f, i) => <img key={f} src={f} alt={`${d.title}, still ${i + 1} of 4`} loading="lazy" width={800} height={500} />)}</div>
          <ol>{d.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        </section>
      )}
      {sites.length > 0 && (
        <section aria-labelledby="atwork"><h2 id="atwork">At work in a whole site</h2><div className="shelf shelf-few">{sites.slice(0, 3).map((s) => <SitePrint key={s.id} s={s} />)}</div></section>
      )}
      {near.length > 0 && (
        <section aria-labelledby="alike">
          <h2 id="alike">{sections[0] ? `Other ways to make ${sectionPhrase(sections[0])}` : 'Hangs near it'}</h2>
          <div className="contact contact-4">{near.map((x) => <Print key={x.key} d={x} />)}</div>
        </section>
      )}
    </article>
  );
}
const TITLE = typeof document === 'undefined' ? '' : document.title;

/** Pieces that could do the same job: they share the first section, then the kind of UI, the motion and the idea. */
function alike(d: PieceT, lib: Library): PieceT[] {
  const first = new Set(lib.sections.find((s) => s.pieces.includes(d.key))?.pieces ?? []);
  const score = (x: PieceT) => (first.has(x.key) ? 3 : 0) + (x.types ?? []).filter((t) => d.types?.includes(t)).length * 2 + (x.motion === d.motion ? 1.5 : 0) + (x.guide?.patterns ?? []).filter((p) => d.guide?.patterns?.includes(p)).length;
  return lib.items.filter((x) => x.key !== d.key).map((x) => [score(x), x] as const).sort((a, b) => b[0] - a[0]).slice(0, 4).map(([, x]) => x);
}
