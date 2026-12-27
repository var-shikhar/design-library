/**
 * Choosing on the wall. The sentence's blanks open a strip of small pictures, one per choice, in place: the designs stay
 * in view right below and change with every tap. Scrolled past, the sentence and its strip float over the wall on glass,
 * so a choice can be changed from anywhere without going back up. Glass is used only here and for the compare tray,
 * the two things that float above the designs.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export interface Choice { id: string; label: string; count?: number; hint?: string; /** A picture of what the choice gives. */ face?: string }
export interface ChoiceSet { name?: string; value?: string; options: Choice[]; onPick: (id: string) => void }
export interface BlankSpec { id: string; before: string; /** Punctuation that follows the blank. */ after?: string; text: string; filled: boolean; title: string; any: string; onClear: () => void; sets: ChoiceSet[] }

interface Props {
  blanks: BlankSpec[];
  /** How many designs fit now, said beside the choices. */
  tally?: ReactNode;
  /** Float the sentence over the page once it is scrolled past. */
  float?: boolean;
  open: string | null;
  onOpen: (id: string | null) => void;
}

export function Chooser({ blanks, tally, float = true, open, onOpen }: Props) {
  const line = useRef<HTMLParagraphElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(false);
  // Opened in its place, the sentence shrinks so the designs come up. It grows back only in view, so nothing jumps while reading.
  const [tucked, setTucked] = useState(!!open);
  if (open && !past && !tucked) setTucked(true);
  if (!open && !past && tucked) setTucked(false);
  const id = useId();
  // A blank that has just been filled gets its marker line drawn; the ones already there when the page came up do not.
  const first = useRef(blanks.map((b) => b.text));
  const now = blanks.find((b) => b.id === open);

  // The sentence has gone under the header: float it. The strip then sits just below the floating sentence.
  useEffect(() => {
    if (!float || !line.current) return;
    const el = line.current;
    let queued = false;
    const look = () => {
      queued = false;
      const top = document.querySelector<HTMLElement>('.topbar')?.offsetHeight ?? 0;
      setPast(el.getBoundingClientRect().bottom < top + 44);
    };
    const on = () => { if (!queued) { queued = true; requestAnimationFrame(look); } };
    look();
    addEventListener('scroll', on, { passive: true }); addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); };
  }, [float, open]);
  // While the strip floats, its place in the page is kept, so nothing below it moves.
  useLayoutEffect(() => { if (slot.current && tray.current && !past) slot.current.style.minHeight = `${tray.current.offsetHeight}px`; if (slot.current && !open) slot.current.style.minHeight = ''; });

  const shut = useCallback(() => { onOpen(null); document.querySelector<HTMLElement>(`[data-blank="${open}"]`)?.focus({ preventScroll: true }); }, [onOpen, open]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') shut(); };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [open, shut]);

  /** After a choice made from further down the wall, bring the first designs that fit up under the strip. */
  const settle = () => { if (past) requestAnimationFrame(() => requestAnimationFrame(() => {
    const first = document.querySelector('[data-results]');
    const under = tray.current?.getBoundingClientRect().bottom ?? 0;
    if (first) scrollTo({ top: Math.max(0, first.getBoundingClientRect().top + scrollY - under - 14), behavior: 'instant' as ScrollBehavior });
  })); };

  const words = (small: boolean) => blanks.map((b, n) => (
    <span key={b.id} className="blank-wrap">{b.before && `${b.before} `}
      <button type="button" className={b.filled ? 'blank is-filled' : 'blank'} data-blank={small === past ? b.id : undefined} aria-expanded={open === b.id} aria-controls={open === b.id ? id : undefined} aria-label={`${b.title}: ${b.text}`}
        onClick={(e) => { const to = open === b.id ? null : b.id; onOpen(to); if (to && e.detail === 0) setTimeout(() => (tray.current?.querySelector<HTMLElement>('.tile[aria-pressed="true"]') ?? tray.current?.querySelector<HTMLElement>('.tile'))?.focus({ preventScroll: true })); }}>
        <span key={b.text} className={b.filled && b.text !== first.current[n] ? 'is-new' : undefined}>{b.text}</span>
      </button>{b.after}{n < blanks.length - 1 && ' '}
    </span>
  ));

  return (
    <>
      <p className="brief" ref={line}>{words(false)}<span className="brief-stop">.</span></p>
      {float && past && <div className="float glass"><div className="float-in"><p>{words(true)}</p>{tally && <span className="tally">{tally}</span>}</div></div>}
      <div className={`tray-slot${now ? ' is-open' : ''}${tucked ? ' is-tucked' : ''}`} ref={slot}>
        {now && (
          <div className={past ? 'tray glass is-floating' : 'tray'} id={id} ref={tray} role="group" aria-label={now.title}>
            <Strip key={now.id} spec={now} tally={past ? undefined : tally} onPicked={settle} onDone={shut} />
          </div>
        )}
      </div>
    </>
  );
}

/** The choices for one blank, as a strip of small pictures to swipe, drag or step through. */
function Strip({ spec, tally, onPicked, onDone }: { spec: BlankSpec; tally?: ReactNode; onPicked: () => void; onDone: () => void }) {
  const sets = spec.sets.filter((s) => s.options.length);
  const [tab, setTab] = useState(() => Math.max(0, sets.findIndex((s) => s.value && s.options.some((o) => o.id === s.value))));
  const run = useRef<HTMLDivElement>(null);
  const [ends, setEnds] = useState([true, true]);
  const tabbed = sets.length > 1 && sets.every((s) => s.options.length > 8);
  const shown = tabbed ? [sets[Math.min(tab, sets.length - 1)]!] : sets;
  const words = shown.every((s) => s.options.every((o) => !o.face));
  const total = shown.reduce((n, s) => n + s.options.length, 0);
  const measure = () => { const r = run.current; if (r) setEnds([r.scrollLeft < 4, r.scrollLeft + r.clientWidth > r.scrollWidth - 4]); };
  // Start with the current choice in view.
  useLayoutEffect(() => {
    const r = run.current; const on = r?.querySelector<HTMLElement>('.tile[aria-pressed="true"]');
    if (r) r.scrollLeft = on ? Math.max(0, on.offsetLeft - r.offsetLeft - 60) : 0;
    measure();
  }, [tab, total]); // eslint-disable-line react-hooks/exhaustive-deps
  const step = (d: number) => run.current?.scrollBy({ left: d * run.current.clientWidth * 0.8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const pick = (f: () => void) => { f(); onPicked(); };
  return (
    <>
      <div className="tray-head">
        <b>{spec.title}</b>
        {tabbed && <span className="tray-tabs">{sets.map((s, n) => <button key={s.name} type="button" aria-pressed={n === tab} onClick={() => setTab(n)}>{s.name}</button>)}</span>}
        {tally && <span className="tally" aria-live="polite">{tally}</span>}
        <button type="button" className="tray-done" onClick={onDone}>Done</button>
      </div>
      {!sets.length ? <p className="tray-wait" role="status">Loading the choices…</p> : (
        <div className="strip">
          <div className={words ? 'tiles tiles-words' : `tiles${total > 14 ? ' tiles-2' : ''}${shown.some((s) => s.options.some((o) => o.count !== undefined)) ? '' : ' tiles-long'}`} ref={run} onScroll={measure}>
            <button type="button" className="tile tile-any" aria-pressed={!spec.filled} onClick={() => pick(spec.onClear)}>{!words && <span className="tile-face" aria-hidden="true">All</span>}<span className="tile-name">{spec.any}</span></button>
            {shown.flatMap((s) => s.options.map((o) => {
              const none = o.count === 0 && s.value !== o.id;
              return (
                <button key={`${s.name}${o.id}`} type="button" className="tile" aria-pressed={s.value === o.id} disabled={none} onClick={() => pick(() => (s.value === o.id ? spec.onClear() : s.onPick(o.id)))}>
                  {!words && <span className="tile-face">{o.face && <img src={o.face} alt="" loading="lazy" decoding="async" width={400} height={250} draggable={false} />}</span>}
                  <span className="tile-name"><span>{o.label}</span>{o.count !== undefined && <i>{o.count}</i>}</span>
                  {o.hint && <small>{o.hint}</small>}
                </button>
              );
            }))}
          </div>
          {!ends[0] && <button type="button" className="strip-go strip-back glass" aria-label="Earlier choices" tabIndex={-1} onClick={() => step(-1)}>←</button>}
          {!ends[1] && <button type="button" className="strip-go strip-on glass" aria-label="More choices" tabIndex={-1} onClick={() => step(1)}>→</button>}
        </div>
      )}
    </>
  );
}
