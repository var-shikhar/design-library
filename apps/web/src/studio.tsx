/**
 * The studio: the shared pieces of the library's own site.
 *
 * Direction: a pin-up wall. Designs hang first, as square-cornered prints on a neutral wall; words come second, in one
 * caption line; everything else waits on the piece's own page. Finding something works like taking a brief: a sentence
 * with blanks to fill. One accent, a vermilion marker line, and it only marks what the visitor chose.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { api } from './api.ts';
import { fits, type Ask } from './ask.ts';
import { Chooser, type BlankSpec, type Choice } from './chooser.tsx';
import { PickButton } from './compare.tsx';
import { colourOf } from './colour.ts';
import PRINTS from './prints.json';
import OPENING_LIST from './opening.json';

export { askFrom, askTo, fits, isAsking, type Ask } from './ask.ts';

export type Motion = 'calm' | 'moderate' | 'bold';
export interface Look { v: number; id: string; name: string; kind: string; mode: string; font?: string; palette?: { bg: string; fg: string; accent: string }; url: string }
export interface Guide { patterns?: string[]; trigger: string[]; use_for: string; sections: string[]; avoid_when: string; phone_cost: 'light' | 'medium' | 'heavy' }
export interface Credit { site?: { name: string; url: string }; reel?: { url: string; by?: string; title?: string }; note: string }
export interface Piece {
  key: string; title: string; summary: string; interaction: string; url: string; built_with: string[]; motion?: Motion; types?: string[]; section_ids?: string[];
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

/**
 * What hangs first when nothing is asked for: a varied opening, then the newest work. opening.json holds these pieces'
 * names and credits, so the wall is up as soon as the page is, before the library itself has loaded.
 */
const OPENING = OPENING_LIST.map((o) => o.key);
export const openingPieces: Piece[] = OPENING_LIST.map((o) => ({ key: o.key, title: o.title, summary: '', interaction: '', url: `/demos/${o.key}.html`, built_with: [], credit: { site: { name: o.site, url: o.url }, note: '' } }));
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
export const smallOf = (d: Piece) => (prints[d.key] ? `/prints/${d.key}-small.webp` : d.frames?.[1] ?? d.frames?.[0]);
export const posterOf = (d: Piece) => (prints[d.key] ? `/prints/${d.key}-large.webp` : d.frames?.[1] ?? d.frames?.[0]);
/** The best still at its middle size. */
export const stillOf = (d: Piece) => stills(d)[0];
/** The four stills in the order things happen. */
export const strip = (d: Piece) => (prints[d.key] ? [1, 2, 3, 4].map((n) => `/prints/${d.key}-${n}.webp`) : d.frames ?? []);

const calmDevice = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

type Turning = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<unknown> } };
const canTurn = () => !!(document as Turning).startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Go to a piece's page with this picture of it flying over to its place there. */
export function carry(el: HTMLElement | null, go: () => void) {
  if (!canTurn()) { el?.classList.contains('room-carried') && el.remove(); go(); return; }
  el?.classList.add('is-taken');
  (document as Turning).startViewTransition!(() => flushSync(go)).finished.catch(() => {});
}
/**
 * The wall hangs itself again: prints that stay move to their new places, new ones come up, the others go. Only what is
 * on screen moves, and the page can be used while it does.
 */
export function rehang(change: () => void) {
  if (!canTurn()) { change(); return; }
  const inView = () => [...document.querySelectorAll<HTMLElement>('.wall [data-print], .contact [data-print]')].filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; }).slice(0, 24);
  const name = (els: HTMLElement[]) => els.forEach((el) => { el.style.viewTransitionName = `p-${el.dataset.print}`; });
  const clear = () => document.querySelectorAll<HTMLElement>('[data-print]').forEach((el) => { el.style.viewTransitionName = ''; });
  const root = document.documentElement; root.classList.add('is-rehanging'); name(inView());
  (document as Turning).startViewTransition!(() => { flushSync(change); clear(); name(inView()); }).finished.catch(() => {}).finally(() => { clear(); root.classList.remove('is-rehanging'); });
}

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
  // The picture throws its own colour on the wall while it is lifted.
  const lit = () => { const s = sheet.current; const im = s?.querySelector('img'); if (!s || !im?.naturalWidth || s.style.getPropertyValue('--light')) return; s.style.setProperty('--light', `rgb(${colourOf(im).rgb.map((v) => Math.round(v * 255)).join(' ')})`); };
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
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !canTurn()) return;
    e.preventDefault();
    carry(sheet.current, () => nav(`/premium/${d.key}`));
  };
  return (
    <figure className="print" data-print={d.key}>
      <Link className="print-link" to={`/premium/${d.key}`} draggable={false} onClick={open}>
        <span className="print-sheet" ref={sheet} onPointerEnter={(e) => { if (e.pointerType === 'mouse') lit(); }} onPointerMove={scrub} onPointerLeave={() => setI(0)}>
          <img src={frames[0]} srcSet={posterSet(d)} sizes={sizes} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" width={800} height={500} draggable={false} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
          {shown > 0 && <img className="print-still" src={frames[shown]} alt="" draggable={false} />}
          <span className="print-ticks" aria-hidden="true">{frames.map((f, n) => <i key={f} className={n === shown ? 'on' : ''} />)}</span>
        </span>
        <span className="print-name">{d.title}</span>
      </Link>
      <PickButton id={d.key} title={d.title} />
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

const MOTION_HINT: Record<Motion, string> = { calm: 'small and quiet, like a law firm', moderate: 'noticeable, like a restaurant', bold: 'the show itself, like a gig' };
const SECTION_PHRASE: Record<string, string> = {
  hero: 'a hero', about: 'an about section', story: 'a story section', 'project-list': 'a project list', news: 'a news section', features: 'a features section', 'how-it-works': 'a how-it-works section',
  menu: 'a menu', navigation: 'a navigation', testimonials: 'testimonials', contact: 'a contact section', form: 'a form', footer: 'a footer', faq: 'an FAQ', stats: 'a stats section', locations: 'a map or location section',
  schedule: 'a schedule', 'line-up': 'a line-up', event: 'an event section', transition: 'a transition', fun: 'something fun', gallery: 'a gallery',
};
export const sectionPhrase = (s?: Pick<Named, 'id' | 'name'>) => (s ? SECTION_PHRASE[s.id] ?? `a ${s.name.toLowerCase()} section` : 'any section');

/** How far a design is from being made for one part or kind: 0 is its main job. A kind of UI it is counts before a part it can fill. */
const madeFor = (d: Piece, id: string) => {
  const kind = d.types?.indexOf(id) ?? -1; const part = d.section_ids?.indexOf(id) ?? -1;
  return Math.min(kind < 0 ? 90 : kind * 10, part < 0 ? 90 : part * 10 + 5) + Math.min(9, d.section_ids?.length ?? 9) / 10;
};
/** Those made mainly for it first; otherwise the order they hang in. */
export const best = (items: Piece[], id: string) => (id ? [...items].sort((a, b) => madeFor(a, id) - madeFor(b, id)) : items);

/** Which sample site shows a kind of business best, for the pictures under "for any site". */
const SITE_SAMPLE: Record<string, string> = {
  'law firms': 'law-practice', 'health, clinics and dentists': 'medical-centre', 'B2B and corporate': 'conference', 'restaurants and cafes': 'restaurant', 'studios and agencies': 'architecture-studio',
  'automobile dealers and services': 'automobile', 'nightlife, pubs and bars': 'pub', 'retail and shops': 'cafe-corner',
};

/** "I need a pricing section with calm motion for law firms." Each underlined part is a choice, shown in pictures. */
export function Brief({ lib, ask, base, tally, float, open, onOpen, onAsk }: { lib: Library | null; ask: Ask; base?: Piece[]; tally?: ReactNode; float?: boolean; open: string | null; onOpen: (id: string | null) => void; onAsk: (a: Ask) => void }) {
  const items = base ?? lib?.items ?? [];
  const section = lib?.sections.find((s) => s.id === ask.section);
  const type = lib?.types.find((t) => t.id === ask.type);
  const pattern = lib?.patterns.find((p) => p.id === ask.pattern);
  // Each choice with how many designs it would give and a picture of one of them, a different one for each where it can be.
  const sets = useMemo(() => {
    if (!lib) return null;
    const noWhat = items.filter(fits(lib, { ...ask, section: '', type: '' }));
    const noMotion = items.filter(fits(lib, ask, 'motion'));
    const noPattern = items.filter(fits(lib, ask, 'pattern'));
    const list = (named: Named[], from: Piece[], has: (x: Named) => (d: Piece) => boolean): Choice[] => {
      const used = new Set<string>();
      const all = named.filter((x) => x.count > 0).map((x) => ({ x, hits: from.filter(has(x)) }));
      const faces = new Map<string, string | undefined>();
      const face = (x: Named, d: Piece) => { used.add(d.key); faces.set(x.id, smallOf(d)); };
      const rare = [...all].sort((a, b) => a.hits.length - b.hits.length).map(({ x, hits }) => ({ x, order: best(hits.length ? hits : lib.items.filter(has(x)), x.id) }));
      // A design made mainly for one choice stands for it; the choices left over take the best one still free.
      for (const { x, order } of rare) { const d = order.find((o) => !used.has(o.key) && madeFor(o, x.id) < 10); if (d) face(x, d); }
      for (const { x, order } of rare) { const d = order.find((o) => !used.has(o.key)) ?? order[0]; if (d && !faces.has(x.id)) face(x, d); }
      return all.map(({ x, hits }) => ({ id: x.id, label: x.name, count: hits.length, face: faces.get(x.id) }));
    };
    const inSection = new Map(lib.sections.map((s) => [s.id, new Set(s.pieces)]));
    const names = new Set(lib.sections.map((s) => s.name.toLowerCase()));
    const used = new Set<string>();
    const siteFace = (name: string, level: string) => {
      const s = lib.samples.find((x) => x.id === SITE_SAMPLE[name]);
      if (s?.thumb) return s.thumb;
      const d = lib.items.find((x) => x.motion === level && !used.has(x.key));
      if (d) used.add(d.key);
      return d && smallOf(d);
    };
    return {
      section: list(lib.sections, noWhat, (x) => (d) => !!inSection.get(x.id)?.has(d.key)),
      // Kinds already named as a part of the page (pricing, testimonials) are not offered twice.
      type: list(lib.types.filter((t) => t.id === ask.type || !names.has(t.name.toLowerCase().split(' and ')[0]!)), noWhat, (x) => (d) => !!d.types?.includes(x.id)),
      motion: list(lib.motion, noMotion, (x) => (d) => d.motion === x.id).map((c) => ({ ...c, hint: MOTION_HINT[c.id as Motion] })),
      pattern: list(lib.patterns, noPattern, (x) => (d) => !!d.guide?.patterns?.includes(x.id)),
      site: lib.motion.map((m) => ({ id: m.id, options: m.suits.map((s) => ({ id: s, label: s[0]!.toUpperCase() + s.slice(1), face: siteFace(s, m.id) })) })),
    };
  }, [lib, items, ask]);
  const what = section ? sectionPhrase(section) + (type ? ` (${type.name.toLowerCase()})` : '') : type ? type.name.toLowerCase() : !lib && (ask.section || ask.type) ? sectionPhrase({ id: ask.section, name: (ask.section || ask.type).replace(/-/g, ' ') }) : 'any section';
  const blanks: BlankSpec[] = [
    { id: 'what', before: 'I need', text: what, filled: !!(ask.section || ask.type), title: 'What are you making?', any: 'Any section', onClear: () => onAsk({ ...ask, section: '', type: '' }),
      sets: [{ name: 'Part of the page', value: ask.section, options: sets?.section ?? [], onPick: (id) => onAsk({ ...ask, section: id, type: '' }) }, { name: 'Kind of UI', value: ask.type, options: sets?.type ?? [], onPick: (id) => onAsk({ ...ask, type: id, section: '' }) }] },
    { id: 'motion', before: 'with', text: ask.motion ? `${ask.motion} motion` : 'any motion', filled: !!ask.motion, title: 'How much should it move?', any: 'Any motion', onClear: () => onAsk({ ...ask, motion: '', site: '' }),
      sets: [{ value: ask.motion, options: sets?.motion ?? [], onPick: (id) => onAsk({ ...ask, motion: id, site: lib?.motion.find((m) => m.id === id)?.suits.includes(ask.site) ? ask.site : '' }) }] },
    { id: 'site', before: 'for', text: ask.site || 'any site', filled: !!ask.site, title: 'Who is it for?', any: 'Any site', onClear: () => onAsk({ ...ask, site: '' }),
      sets: (sets?.site ?? []).map((m) => ({ name: m.id, value: ask.site, options: m.options, onPick: (id: string) => onAsk({ ...ask, site: id, motion: m.id }) })) },
    ...(pattern ? [{ id: 'pattern', before: 'using the idea', text: `“${pattern.name}”`, filled: true, title: 'Which design idea?', any: 'Any idea', onClear: () => onAsk({ ...ask, pattern: '' }),
      sets: [{ value: ask.pattern, options: sets?.pattern ?? [], onPick: (id: string) => onAsk({ ...ask, pattern: id }) }] }] : []),
  ];
  return <Chooser blanks={blanks} tally={tally} float={float} open={open} onOpen={onOpen} />;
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
