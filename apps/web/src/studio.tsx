/**
 * The studio: the shared pieces of the library's own site.
 *
 * Direction: a pin-up wall. Designs hang first, as square-cornered prints on a neutral wall; words come second, in one
 * caption line; everything else waits on the piece's own page. Finding something works like taking a brief: a sentence
 * with blanks to fill. One accent, a vermilion marker line, and it only marks what the visitor chose.
 */
import React, { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { api } from './api.ts';
import { fits, type Ask } from './ask.ts';
import PRINTS from './prints.json';

export { askFrom, askTo, fits, isAsking, type Ask } from './ask.ts';

export type Motion = 'calm' | 'moderate' | 'bold';
export interface Look { v: number; id: string; name: string; kind: string; mode: string; font?: string; palette?: { bg: string; fg: string; accent: string }; url: string }
export interface Guide { patterns?: string[]; trigger: string[]; use_for: string; sections: string[]; avoid_when: string; phone_cost: 'light' | 'medium' | 'heavy' }
export interface Credit { site?: { name: string; url: string }; reel?: { url: string; by?: string; title?: string }; note: string }
export interface Piece {
  key: string; title: string; summary: string; interaction: string; url: string; built_with: string[]; motion?: Motion; types?: string[];
  steps?: string[]; frames?: string[]; layout_why?: string; credit?: Credit; looks?: Look[]; guide?: Guide;
}
export interface Named { id: string; name: string; what?: string; count: number }
export interface Pattern extends Named { idea: string; why: string }
export interface MotionLevel { id: Motion; name: string; what: string; suits: string[]; count: number }
export interface TopSite { name: string; url: string; discover_id: string; seen: string; why: string; piece?: string; piece_url?: string | null }
export interface Sample {
  id: string; title: string; industry: string; field?: string | null; variant?: string | null; choose_when?: string | null; motion_level: Motion;
  visitor_goal: string; pieces_used: string[]; pages?: { file: string; title: string; url: string }[]; url: string; thumb: string | null;
}
export interface SectionInfo extends Named { pieces: string[] }
export interface Library {
  items: Piece[]; total: { pieces: number; looks: number }; sites: TopSite[]; patterns: Pattern[]; types: Named[]; motion: MotionLevel[]; samples: Sample[];
  sections: SectionInfo[]; byKey: Map<string, Piece>;
}

/* ------------------------------------------------------------------ data */

let cached: Library | null = null;
let loading: Promise<Library> | null = null;
/** The whole Premium library, read once per visit: every studio page draws from it, so moving between them is instant. */
function loadLibrary(): Promise<Library> {
  loading ??= Promise.all([api('/premium'), api('/premium/sections')]).then(([p, s]) => {
    cached = { ...p, sites: p.sites ?? [], samples: p.samples ?? [], sections: s.items, items: hang(p.items), byKey: new Map(p.items.map((d: Piece) => [d.key, d])) };
    return cached!;
  }).catch((e) => { loading = null; throw e; });
  return loading;
}
export function useLibrary() {
  const [data, setData] = useState<Library | null>(cached);
  const [error, setError] = useState<Error | null>(null);
  useEffect(() => { let on = true; if (!data) loadLibrary().then((d) => on && setData(d), (e) => on && setError(e)); return () => { on = false; }; }, [data]);
  return { data, error };
}

/** What hangs first when nothing is asked for: a varied opening, then the newest work. */
const OPENING = ['filter-gate', 'product-flip', 'counted-sentence', 'field-plates', 'still-life-light', 'brace-yourself', 'exploded-view', 'channel-dive', 'whos-in-which-room',
  'oversize-claim', 'filed-under', 'clear-skies', 'leader-menu', 'sound-fan', 'fanned-cards', 'versus-split', 'price-ladder', 'copy-pile', 'lit-districts', 'void-figure', 'ink-rise', 'six-stages'];
function hang(items: Piece[]): Piece[] {
  const first = OPENING.map((k) => items.find((d) => d.key === k)).filter((d): d is Piece => !!d);
  const rest = items.filter((d) => !OPENING.includes(d.key)).reverse();
  return [...first, ...rest];
}

/* ------------------------------------------------------------------ prints */

const prints = PRINTS as Record<string, number>;
/** A piece's stills in the order they are shown: its best moment first, then the others. */
function stills(d: Piece): string[] {
  const best = prints[d.key];
  if (!best) return d.frames ?? [];
  return [best, ...[1, 2, 3, 4].filter((n) => n !== best)].map((n) => `/prints/${d.key}-${n}.webp`);
}
const posterSet = (d: Piece) => (prints[d.key] ? `/prints/${d.key}-small.webp 400w, /prints/${d.key}-${prints[d.key]}.webp 800w, /prints/${d.key}-large.webp 1600w` : undefined);
export const posterOf = (d: Piece) => (prints[d.key] ? `/prints/${d.key}-large.webp` : d.frames?.[1] ?? d.frames?.[0]);
/** The four stills in the order things happen. */
export const strip = (d: Piece) => (prints[d.key] ? [1, 2, 3, 4].map((n) => `/prints/${d.key}-${n}.webp`) : d.frames ?? []);

const calmDevice = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

/** On touch screens a print plays through its stills as it is scrolled up the screen. One listener serves every print. */
const watched = new Map<Element, (p: number) => void>();
let bound = false;
function watchScroll(el: Element, fn: (p: number) => void) {
  watched.set(el, fn);
  if (!bound) {
    bound = true;
    let queued = false;
    addEventListener('scroll', () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        const h = innerHeight;
        for (const [node, f] of watched) {
          const r = node.getBoundingClientRect();
          if (r.bottom < 0 || r.top > h) continue;
          f(Math.min(1, Math.max(0, (h * 0.62 - (r.top + r.height / 2)) / (h * 0.42))));
        }
      });
    }, { passive: true });
  }
  return () => { watched.delete(el); };
}

/**
 * One design on the wall: the picture, its name and whose idea it was. Moving the pointer across it plays it through its
 * four stills, so a visitor sees what it does before opening it. Nothing moves by itself.
 */
export function Print({ d, sizes = '(max-width: 760px) 94vw, 460px', eager = false, note }: { d: Piece; sizes?: string; eager?: boolean; note?: ReactNode }) {
  const frames = useMemo(() => stills(d), [d]);
  const [i, setI] = useState(0);
  const [ready, setReady] = useState(false);
  const sheet = useRef<HTMLSpanElement>(null);
  const load = useCallback(() => {
    if (ready || frames.length < 2 || calmDevice()) return;
    void Promise.all(frames.slice(1).map((src) => new Promise((r) => { const im = new Image(); im.onload = im.onerror = r; im.src = src; }))).then(() => setReady(true));
  }, [frames, ready]);
  useEffect(() => {
    const el = sheet.current;
    if (!el || !matchMedia('(hover: none)').matches) return;
    return watchScroll(el, (p) => { if (p > 0.02) load(); setI(Math.min(frames.length - 1, Math.floor(p * frames.length))); });
  }, [frames, load]);
  const scrub = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    load();
    const r = e.currentTarget.getBoundingClientRect();
    setI(Math.min(frames.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * frames.length))));
  };
  const shown = ready ? i : 0;
  const nav = useNavigate();
  // Opening a piece carries its print over to the workbench, where the browser can do that. Any other click is a plain link.
  const open = (e: React.MouseEvent) => {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<unknown> } };
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !doc.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    e.preventDefault();
    sheet.current?.classList.add('is-taken');
    doc.startViewTransition(() => flushSync(() => nav(`/premium/${d.key}`))).finished.catch(() => {});
  };
  return (
    <figure className="print">
      <Link className="print-link" to={`/premium/${d.key}`} draggable={false} onClick={open}>
        <span className="print-sheet" ref={sheet} onPointerMove={scrub} onPointerLeave={() => setI(0)}>
          <img src={frames[0]} srcSet={posterSet(d)} sizes={sizes} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" width={800} height={500} draggable={false} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
          {shown > 0 && <img className="print-still" src={frames[shown]} alt="" draggable={false} />}
          <span className="print-ticks" aria-hidden="true">{frames.map((f, n) => <i key={f} className={n === shown ? 'on' : ''} />)}</span>
        </span>
        <span className="print-name">{d.title}</span>
      </Link>
      <figcaption>{note ?? <CreditLine credit={d.credit} />}</figcaption>
    </figure>
  );
}

/** Whose idea a piece came from, always in view, with the link to see it live. */
export function CreditLine({ credit }: { credit?: Credit }) {
  if (!credit) return null;
  if (credit.site) return <>Idea from <a href={credit.site.url} target="_blank" rel="noopener noreferrer">{credit.site.name}<Out /></a></>;
  if (credit.reel) return <>Idea from <a href={credit.reel.url} target="_blank" rel="noopener noreferrer">a reel{credit.reel.by ? ` by @${credit.reel.by}` : ''}<Out /></a></>;
  return <>Idea from a creator site, to be confirmed</>;
}
export const Out = () => <span className="out" aria-hidden="true">&#8239;↗</span>;

/** A whole site on the wall. */
export function SitePrint({ s, sizes = '(max-width: 760px) 94vw, 640px', eager = false }: { s: Sample; sizes?: string; eager?: boolean }) {
  const [name, what] = splitTitle(s.title);
  return (
    <figure className="print print-site">
      <a className="print-link" href={s.url} target="_blank" rel="noopener" draggable={false}>
        <span className="print-sheet">{s.thumb ? <img src={s.thumb} sizes={sizes} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" width={1200} height={750} draggable={false} /> : <span className="print-word">{name}</span>}</span>
        <span className="print-name">{name}<Out /></span>
      </a>
      <figcaption>{what ? `Whole site: ${what}` : 'Whole site'}</figcaption>
    </figure>
  );
}
/** "Linden Row, employment lawyers for…" is a name and what it is. */
export function splitTitle(t: string): [string, string] { const m = /^(.*?)(?:,| ·|:)\s+(.*)$/.exec(t); return m ? [m[1]!, m[2]!] : [t, '']; }

/** The wall: rows of prints in changing sizes, so the eye always has one to land on first. */
export function Wall({ items, dense = false, label }: { items: Piece[]; dense?: boolean; label: string }) {
  if (dense) {
    return <div className="contact" role="list" aria-label={label}>{items.map((d) => <div role="listitem" key={d.key}><Print d={d} sizes="(max-width: 760px) 46vw, 220px" /></div>)}</div>;
  }
  const rows: { kind: string; items: Piece[] }[] = [];
  const cycle: [string, number][] = [['left', 3], ['trio', 3], ['right', 3], ['pair', 2]];
  for (let at = 0, n = 0; at < items.length; n++) {
    const left = items.length - at;
    let [kind, size] = cycle[n % cycle.length]!;
    if (left < size) { size = left; kind = left === 1 ? 'one' : 'pair'; }
    rows.push({ kind, items: items.slice(at, at + size) });
    at += size;
  }
  return (
    <div className="wall" role="list" aria-label={label}>
      {rows.map((r, n) => (
        <div key={r.items[0]!.key} className={`row row-${r.kind}`} role="presentation">
          {r.items.map((d, k) => {
            const big = (r.kind === 'left' && k === 0) || (r.kind === 'right' && k === 2) || r.kind === 'pair' || r.kind === 'one';
            return <div role="listitem" key={d.key} className={big ? 'big' : ''}><Print d={d} eager={n === 0} sizes={big ? '(max-width: 760px) 94vw, 880px' : '(max-width: 760px) 47vw, 420px'} /></div>;
          })}
        </div>
      ))}
    </div>
  );
}
export const WallSkeleton = () => (
  <div className="wall" role="status" aria-label="Loading designs"><div className="row row-left">{[0, 1, 2].map((i) => <div key={i} className={i ? '' : 'big'}><div className="print"><span className="print-sheet print-empty" /></div></div>)}</div></div>
);

/* ------------------------------------------------------------------ the brief: a sentence with blanks */

export interface Option { id: string; label: string; count?: number; hint?: string }
export interface OptionGroup { name?: string; note?: string; options: Option[]; value?: string; onPick: (id: string) => void }

/** One blank in the sentence. It opens a sheet of choices; on a phone the sheet comes up from the bottom. */
export function Blank({ text, filled, title, groups, any, onClear }: { text: string; filled: boolean; title: string; groups: OptionGroup[]; any: string; onClear: () => void }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const close = (refocus = true) => { setOpen(false); if (refocus) btn.current?.focus({ preventScroll: true }); };
  useEffect(() => {
    if (!open) return;
    const at = panel.current?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? panel.current?.querySelector<HTMLElement>('button');
    at?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    const out = (e: PointerEvent) => { const t = e.target as Node; if (!panel.current?.contains(t) && !btn.current?.contains(t)) close(false); };
    const leave = (e: FocusEvent) => { if (e.relatedTarget && !panel.current?.contains(e.relatedTarget as Node) && e.relatedTarget !== btn.current) setOpen(false); };
    const p = panel.current;
    document.addEventListener('keydown', key); document.addEventListener('pointerdown', out); p?.addEventListener('focusout', leave);
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', out); p?.removeEventListener('focusout', leave); };
  }, [open]);
  return (
    <span className="blank-wrap">
      <button ref={btn} type="button" className={filled ? 'blank is-filled' : 'blank'} aria-expanded={open} aria-controls={open ? id : undefined} aria-label={`${title}: ${text}`} onClick={() => setOpen((o) => !o)}>
        <span>{text}</span>
      </button>
      {open && (
        <>
          <span className="sheet-shade" aria-hidden="true" />
          <div ref={panel} id={id} className="sheet" role="dialog" aria-label={title}>
            <div className="sheet-head"><b>{title}</b><button type="button" className="sheet-any" aria-pressed={!filled} onClick={() => { onClear(); close(); }}>{any}</button></div>
            {groups.every((g) => !g.options.length) && <p className="sheet-name" role="status">Loading the choices…</p>}
            {groups.filter((g) => g.options.length).map((g, n) => (
              <div key={g.name ?? n} className="sheet-group">
                {g.name && <p className="sheet-name">{g.name}{g.note && <span> {g.note}</span>}</p>}
                <ul>
                  {g.options.map((o) => (
                    <li key={o.id}><button type="button" aria-pressed={g.value === o.id} disabled={o.count === 0 && g.value !== o.id} onClick={() => { g.onPick(o.id); close(); }}>
                      <span>{o.label}{o.hint && <small>{o.hint}</small>}</span>{o.count !== undefined && <i>{o.count}</i>}
                    </button></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </>
      )}
    </span>
  );
}

const MOTION_HINT: Record<Motion, string> = { calm: 'small and quiet, like a law firm', moderate: 'noticeable, like a restaurant', bold: 'the show itself, like a gig' };
const SECTION_PHRASE: Record<string, string> = {
  hero: 'a hero', about: 'an about section', story: 'a story section', 'project-list': 'a project list', news: 'a news section', features: 'a features section', 'how-it-works': 'a how-it-works section',
  menu: 'a menu', navigation: 'a navigation', testimonials: 'testimonials', contact: 'a contact section', form: 'a form', footer: 'a footer', faq: 'an FAQ', stats: 'a stats section', locations: 'a map or location section',
  schedule: 'a schedule', 'line-up': 'a line-up', event: 'an event section', transition: 'a transition', fun: 'something fun', gallery: 'a gallery',
};
export const sectionPhrase = (s?: Pick<Named, 'id' | 'name'>) => (s ? SECTION_PHRASE[s.id] ?? `a ${s.name.toLowerCase()} section` : 'any section');

/** "I need a pricing section with calm motion for law firms." Each underlined part is a choice. */
export function Brief({ lib, ask, base, onAsk }: { lib: Library | null; ask: Ask; base?: Piece[]; onAsk: (a: Ask) => void }) {
  const items = base ?? lib?.items ?? [];
  const section = lib?.sections.find((s) => s.id === ask.section);
  const type = lib?.types.find((t) => t.id === ask.type);
  const pattern = lib?.patterns.find((p) => p.id === ask.pattern);
  const counts = useMemo(() => {
    if (!lib) return null;
    const noWhat = items.filter(fits(lib, { ...ask, section: '', type: '' }));
    const noMotion = items.filter(fits(lib, ask, 'motion'));
    const noPattern = items.filter(fits(lib, ask, 'pattern'));
    return {
      section: new Map(lib.sections.map((s) => { const set = new Set(s.pieces); return [s.id, noWhat.filter((d) => set.has(d.key)).length]; })),
      type: new Map(lib.types.map((t) => [t.id, noWhat.filter((d) => d.types?.includes(t.id)).length])),
      motion: new Map(lib.motion.map((m) => [m.id as string, noMotion.filter((d) => d.motion === m.id).length])),
      pattern: new Map(lib.patterns.map((p) => [p.id, noPattern.filter((d) => d.guide?.patterns?.includes(p.id)).length])),
    };
  }, [lib, items, ask]);
  const what = section ? sectionPhrase(section) + (type ? ` (${type.name.toLowerCase()})` : '') : type ? type.name.toLowerCase() : !lib && (ask.section || ask.type) ? sectionPhrase({ id: ask.section, name: (ask.section || ask.type).replace(/-/g, ' ') }) : 'any section';
  const opts = (list: Named[] = [], c?: Map<string, number>) => list.filter((x) => x.count > 0).map((x) => ({ id: x.id, label: x.name, count: c?.get(x.id) }));
  return (
    <p className="brief">
      I need{' '}
      <Blank text={what} filled={!!(section || type)} title="What are you making?" any="Any section" onClear={() => onAsk({ ...ask, section: '', type: '' })}
        groups={[
          { name: 'A part of the page', value: ask.section, options: opts(lib?.sections, counts?.section), onPick: (id) => onAsk({ ...ask, section: id, type: '' }) },
          { name: 'Or a kind of UI', value: ask.type, options: opts(lib?.types, counts?.type), onPick: (id) => onAsk({ ...ask, type: id, section: '' }) },
        ]} />{' '}
      with{' '}
      <Blank text={ask.motion ? `${ask.motion} motion` : 'any motion'} filled={!!ask.motion} title="How much should it move?" any="Any motion" onClear={() => onAsk({ ...ask, motion: '', site: '' })}
        groups={[{ value: ask.motion, options: (lib?.motion ?? []).map((m) => ({ id: m.id, label: m.name, count: counts?.motion.get(m.id), hint: MOTION_HINT[m.id] })),
          onPick: (id) => onAsk({ ...ask, motion: id, site: lib?.motion.find((m) => m.id === id)?.suits.includes(ask.site) ? ask.site : '' }) }]} />{' '}
      for{' '}
      <Blank text={ask.site || 'any site'} filled={!!ask.site} title="Who is it for?" any="Any site" onClear={() => onAsk({ ...ask, site: '' })}
        groups={(lib?.motion ?? []).map((m) => ({ name: `${m.name} motion suits`, value: ask.site, options: m.suits.map((s) => ({ id: s, label: s })), onPick: (id: string) => onAsk({ ...ask, site: id, motion: m.id }) }))} />
      {pattern && <>, using the idea{' '}
        <Blank text={`“${pattern.name}”`} filled title="Which design idea?" any="Any idea" onClear={() => onAsk({ ...ask, pattern: '' })}
          groups={[{ value: ask.pattern, options: opts(lib?.patterns, counts?.pattern), onPick: (id) => onAsk({ ...ask, pattern: id }) }]} /></>}
      <span className="brief-stop">.</span>
    </p>
  );
}

/** The same request in the visitor's own words. */
export function WordSearch({ value, onChange, label, placeholder }: { value: string; onChange: (q: string) => void; label: string; placeholder: string }) {
  const [text, setText] = useState(value);
  useEffect(() => { setText((t) => (t.trim() === value ? t : value)); }, [value]);
  useEffect(() => { if (text.trim() === value) return; const t = setTimeout(() => onChange(text.trim()), 320); return () => clearTimeout(t); }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <form className="words" role="search" onSubmit={(e) => { e.preventDefault(); onChange(text.trim()); }}>
      <input type="search" value={text} onChange={(e) => setText(e.target.value)} aria-label={label} placeholder={placeholder} autoComplete="off" enterKeyHint="search" />
    </form>
  );
}
