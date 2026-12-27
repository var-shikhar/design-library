import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.ts';
import { ErrorBox, useLoad } from '../ui.tsx';
import { askTo, Brief, Out, posterOf, Print, SitePrint, useLibrary, WordSearch, type Ask, type Library, type Piece, type Sample, openingPieces } from '../studio.tsx';
import { StepBack } from '../room.tsx';
import { LinkPrint, type LinkCard } from './LinkOuts.tsx';

const EMPTY: Ask = { q: '', section: '', type: '', motion: '', pattern: '', site: '' };

/**
 * The studio's front room. The brief is the first thing to touch, the long wall the first thing to see; then whole
 * sites, a plan chest that opens by the part of the page, and the shelf of live sites.
 */
export function Home() {
  const { data: lib, error } = useLibrary();
  const nav = useNavigate();
  const [open, setOpen] = useState<string | null>(null);
  const go = (a: Ask) => nav(`/premium?${askTo(a)}`, { state: { open } });
  const shelf = useLoad(() => api<{ total: number; items: LinkCard[] }>('/discover', { query: { limit: 40 } }), []);
  const links = (shelf.data?.items ?? []).filter((c) => c.preview?.image).slice(0, 4);
  return (
    <div className="studio home">
      <header className="ask">
        <h1 className="ask-line">A wall of web designs to study, take apart and build from.</h1>
        <Brief lib={lib} ask={EMPTY} onAsk={go} float={false} open={open} onOpen={setOpen} />
        <WordSearch value="" onChange={(q) => go({ ...EMPTY, q })} label="Search the designs in your own words" placeholder="Or say it in your own words" />
      </header>
      <ErrorBox error={error} />
      <LongWall lib={lib} />
      {lib && <StepBack lib={lib} />}

      {!!lib?.samples.length && (
        <section aria-labelledby="sites">
          <div className="head"><h2 id="sites">Whole sites, not only parts</h2><p className="head-note">Made-up businesses, designed end to end from the pieces on the wall. Each opens as a working site.</p><Link to="/sample-sites">All {lib.samples.length} sample sites</Link></div>
          <div className="shelf">{pickSites(lib.samples).map((s) => <SitePrint key={s.id} s={s} />)}</div>
        </section>
      )}

      {lib && <PlanChest lib={lib} />}

      {links.length > 0 && <section aria-labelledby="shelf">
        <div className="head"><h2 id="shelf">Live sites worth studying</h2><p className="head-note">{shelf.data ? `${shelf.data.total.toLocaleString('en')} sites` : 'Sites'} by other people. We link to them and copy nothing.</p><Link to="/discover">Open Discover</Link></div>
        <div className="contact contact-4">{links.map((c) => <LinkPrint key={c.id} c={c} />)}</div>
      </section>}

      {(lib || error) && <section className="agents-line" aria-labelledby="agents">
        <h2 id="agents">Your coding agent can walk in too.</h2>
        <p>It reads the same wall over an API and an MCP server, starting with our design method, so it picks a fitting piece and changes it to suit your brief.</p>
        <p><Link className="button" to="/agents">Connect an agent</Link></p>
      </section>}
    </div>
  );
}

/** Three sites that look nothing alike, one per motion level where there is one. */
function pickSites(all: Sample[]): Sample[] {
  const want = ['salon-atelier', 'restaurant', 'law-practice', 'pub'];
  const first = want.map((id) => all.find((s) => s.id === id)).filter((s): s is Sample => !!s);
  return [...first, ...all.filter((s) => !want.includes(s.id))].slice(0, 4);
}

/** The long wall: prints at three sizes, two rows deep, that runs past the edge of the screen. Swipe, drag or use the arrows to walk along it. */
function LongWall({ lib }: { lib: Library | null }) {
  const run = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean; held: boolean; at: number; lastX: number; v: number } | null>(null);
  const items = lib?.items ?? openingPieces;
  const columns = useMemo(() => {
    const out: { kind: 'big' | 'duo' | 'mid'; items: Piece[] }[] = [];
    const cycle = [['duo', 2], ['big', 1], ['duo', 2], ['mid', 1], ['duo', 2], ['big', 1], ['duo', 2], ['big', 1], ['duo', 2]] as const;
    let at = 0;
    for (const [kind, n] of [['big', 1] as const, ...cycle]) { const part = items.slice(at, at + n); if (part.length < n) break; out.push({ kind, items: part }); at += n; }
    return out;
  }, [items]);
  // Walking has weight: the prints lean with the pace and settle when it stops, and a thrown wall coasts a little.
  useEffect(() => {
    const el = run.current; if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let lean = 0, at = el.scrollLeft, raf = 0, last = 0;
    const tick = (t: number) => {
      const dt = Math.min(40, t - (last || t - 16)); last = t;
      const pace = (el.scrollLeft - at) / dt; at = el.scrollLeft;
      lean += (Math.max(-1, Math.min(1, pace / 2.6)) * 9 - lean) * (1 - Math.exp(-dt / 110));
      if (Math.abs(lean) < 0.04 && !pace) { lean = 0; last = 0; el.style.removeProperty('--lean'); el.classList.remove('is-walking'); raf = 0; return; }
      el.style.setProperty('--lean', `${lean.toFixed(2)}deg`); raf = requestAnimationFrame(tick);
    };
    const on = () => { if (!raf) { at = el.scrollLeft; el.classList.add('is-walking'); raf = requestAnimationFrame(tick); } };
    el.addEventListener('scroll', on, { passive: true });
    return () => { el.removeEventListener('scroll', on); cancelAnimationFrame(raf); };
  }, []);
  const throwOn = (v: number) => {
    const el = run.current; if (!el || Math.abs(v) < 0.25 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let last = 0; const go = (t: number) => { if (drag.current?.held) return; const dt = Math.min(40, t - (last || t - 16)); last = t; const was = el.scrollLeft; el.scrollLeft = was - v * dt; v *= Math.exp(-dt / 340); if (Math.abs(v) > 0.03 && el.scrollLeft !== was) requestAnimationFrame(go); }; requestAnimationFrame(go);
  };
  const step = (dir: number) => run.current?.scrollBy({ left: dir * run.current.clientWidth * 0.7, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  return (
    <section className="long" aria-label="On the wall now">
      <div className="long-run" ref={run} tabIndex={-1}
        onPointerDown={(e) => { if (e.pointerType === 'mouse' && e.button === 0) drag.current = { x: e.clientX, left: run.current!.scrollLeft, moved: false, held: true, at: e.timeStamp, lastX: e.clientX, v: 0 }; }}
        onPointerMove={(e) => { const g = drag.current; if (!g?.held) return; const by = e.clientX - g.x; if (!g.moved && Math.abs(by) < 6) return; if (!g.moved) { g.moved = true; run.current!.classList.add('is-dragging'); run.current!.setPointerCapture(e.pointerId); } run.current!.scrollLeft = g.left - by; const dt = e.timeStamp - g.at; if (dt > 0) { g.v = g.v * 0.6 + ((e.clientX - g.lastX) / dt) * 0.4; g.at = e.timeStamp; g.lastX = e.clientX; } }}
        onPointerUp={(e) => { const g = drag.current; if (g) g.held = false; if (g?.moved && e.timeStamp - g.at < 80) throwOn(g.v); if (drag.current?.moved) setTimeout(() => run.current?.classList.remove('is-dragging')); drag.current = drag.current?.moved ? drag.current : null; setTimeout(() => { drag.current = null; }); }}
        onPointerCancel={() => { drag.current = null; run.current?.classList.remove('is-dragging'); }}
        onClickCapture={(e) => { if (drag.current?.moved) { e.preventDefault(); e.stopPropagation(); } }}>
        {columns.map((c, n) => <div key={c.items[0]!.key} className={`col col-${c.kind}`}>{c.items.map((d) => <Print key={d.key} d={d} eager={n < 3} sizes={c.kind === 'big' ? '(max-width: 760px) 84vw, 860px' : '(max-width: 760px) 40vw, 400px'} />)}</div>)}
        {lib && <Link className="long-end" to="/premium"><b>All {lib.total.pieces}</b><span>See the whole wall</span></Link>}
      </div>
      <div className="long-bar">
        <Link to="/premium">{lib ? `See all ${lib.total.pieces} designs` : 'See all the designs'}</Link>
        <span><button type="button" className="secondary" onClick={() => step(-1)} aria-label="Walk left along the wall">←</button><button type="button" className="secondary" onClick={() => step(1)} aria-label="Walk right along the wall">→</button></span>
      </div>
    </section>
  );
}

/** The plan chest: every part of a page as a drawer. Pointing at one shows what is inside. */
function PlanChest({ lib }: { lib: Library }) {
  const drawers = lib.sections.filter((s) => s.count > 0);
  const [open, setOpen] = useState('hero');
  const inside = (id: string) => { const keys = lib.sections.find((s) => s.id === id)?.pieces ?? []; const list = lib.items.filter((d) => keys.includes(d.key)); return list; };
  // A drawer's label print is the piece most made for it: the one filed under the fewest other parts.
  const face = (id: string) => [...inside(id)].sort((a, b) => lib.sections.filter((s) => s.pieces.includes(a.key)).length - lib.sections.filter((s) => s.pieces.includes(b.key)).length)[0];
  const top = face(open);
  const name = drawers.find((s) => s.id === open);
  return (
    <section className="chest" aria-labelledby="chest">
      <div className="head"><h2 id="chest">Go straight to the part you are making</h2></div>
      <div className="chest-in">
        <ul className="drawers">
          {drawers.map((s) => <li key={s.id}><Link to={`/premium?section=${s.id}`} className={s.id === open ? 'on' : ''} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOpen(s.id); }} onFocus={() => setOpen(s.id)}>{s.name}<i>{s.count}</i></Link></li>)}
        </ul>
        {top && <Link className="chest-face" to={`/premium/${top.key}`} aria-label={`${top.title}, from ${name?.name}`} tabIndex={-1}><img src={posterOf(top)} alt="" width={1600} height={1000} loading="lazy" /><span>{name?.name}: {top.title}<Out /></span></Link>}
      </div>
    </section>
  );
}
