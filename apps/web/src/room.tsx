/**
 * Step back: the whole wall in one view. Scrolling moves the visitor away from one design until every design hangs in
 * sight; there they can turn the room, lift a print to see it larger, and hang the wall again by colour or by how much
 * it moves. The drawing is in scene.ts and loads only when this part of the page is near. Without WebGL, or when the
 * visitor saves data, the same designs hang as a plain wall of links.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { CreditLine, carry, smallOf, stillOf, type Library, type Motion } from './studio.tsx';
import type { GroupLabel, Order, Scene, Tag } from './scene.ts';

const ORDERS: [Order, string][] = [['hung', 'As they hang'], ['colour', 'By colour'], ['motion', 'By motion']];
const MOTION_NAME: Record<Motion, string> = { calm: 'Calm', moderate: 'Moderate', bold: 'Bold' };
const LEVELS: Motion[] = ['calm', 'moderate', 'bold'];

/** The order chosen, kept while the site is open, so coming back from a design finds the wall as it was left. */
let kept: Order = 'hung';

export function StepBack({ lib }: { lib: Library }) {
  const box = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const tagEl = useRef<HTMLDivElement>(null);
  const groupEls = useRef<Record<string, HTMLSpanElement | null>>({});
  const scene = useRef<Scene | null>(null);
  const [near, setNear] = useState(false);
  const [plain, setPlain] = useState(() => !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData);
  const [order, setOrder] = useState<Order>(kept);
  const [up, setUp] = useState(-1);
  const [touch, setTouch] = useState(false);
  const nav = useNavigate();
  const items = lib.items;
  const calm = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  // Everything here waits until the visitor is about to reach it.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '900px 0px' });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near || plain) return;
    let off = false; const undo: (() => void)[] = [];
    void import('./scene.ts').then(({ makeScene }) => {
      const el = stage.current; if (off || !el) return;
      const canvas = document.createElement('canvas'); canvas.className = 'room-canvas'; canvas.setAttribute('aria-hidden', 'true'); el.prepend(canvas);
      let shown = -1;
      const s = makeScene(canvas, items.map((d) => ({ key: d.key, small: smallOf(d) ?? '', sharp: stillOf(d), group: d.motion })), {
        groups: LEVELS, calm,
        reserve: () => ({ top: 14, bottom: (bar.current?.offsetHeight ?? 56) + 12 }),
        onTag: (t: Tag | null) => {
          if ((t?.index ?? -1) !== shown) { shown = t?.index ?? -1; setUp(shown); }
          const g = tagEl.current; if (t && g) g.style.transform = `translate(${Math.round(t.x - t.w / 2)}px, ${Math.round(t.y + t.h / 2)}px)`, g.style.width = `${Math.round(t.w)}px`, g.dataset.rect = [t.x - t.w / 2, t.y - t.h / 2, t.w, t.h].join(' ');
        },
        onFar: (far) => el.classList.toggle('is-far', far),
        onGroups: (gs: GroupLabel[]) => { for (const id of LEVELS) { const g = groupEls.current[id]; const at = gs.find((x) => x.id === id); if (g) { g.style.opacity = at ? '1' : '0'; if (at) g.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translateY(-100%)`; } } },
      });
      if (!s) { canvas.remove(); setPlain(true); return; }
      scene.current = s; if (kept !== 'hung') s.order(kept);
      canvas.addEventListener('room-lost', () => setPlain(true));
      const scroll = () => {
        const r = box.current!.getBoundingClientRect(); const top = parseFloat(getComputedStyle(el).top) || 0; const run = r.height - el.offsetHeight;
        // It begins as the room comes into view and is done a little before the page moves on.
        const lead = innerHeight * 0.35; s.step((top + lead - r.top) / Math.max(1, run * 0.8 + lead));
      };
      scroll(); addEventListener('scroll', scroll, { passive: true });
      const ro = new ResizeObserver(() => { s.resize(); scroll(); }); ro.observe(el);
      const io = new IntersectionObserver(([e]) => s.show(!!e?.isIntersecting)); io.observe(el);
      const mo = new MutationObserver(() => s.theme()); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      undo.push(() => { removeEventListener('scroll', scroll); ro.disconnect(); io.disconnect(); mo.disconnect(); s.end(); canvas.remove(); scene.current = null; });
    }).catch(() => setPlain(true));
    return () => { off = true; undo.forEach((f) => f()); };
  }, [near, plain, items, calm]);

  /* ---- the hand: point to lift, drag to turn, press to open ---- */
  const drag = useRef<{ x: number; y: number; last: number; moved: boolean; id: number } | null>(null);
  const at = (e: React.PointerEvent) => { const r = stage.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
  const open = (i: number) => {
    const d = items[i]; const rect = tagEl.current?.dataset.rect?.split(' ').map(Number); if (!d) return;
    // The lifted print itself is carried over to its own page.
    const img = new Image(); img.src = stillOf(d) ?? smallOf(d) ?? ''; img.className = 'room-carried'; img.alt = '';
    if (rect) { const [x, y, w, h] = rect; Object.assign(img.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` }); stage.current!.append(img); }
    carry(img, () => nav(`/premium/${d.key}`));
  };
  const choose = (o: Order) => { setOrder(o); kept = o; scene.current?.order(o); };
  const d = up >= 0 ? items[up] : undefined;

  return (
    <section className={`room${plain ? ' is-plain' : ''}`} ref={box} aria-labelledby="room">
      <div className="head room-head"><h2 id="room">Step back and see it all</h2><p className="head-note">All {lib.total.pieces} designs on one wall. {plain ? 'Press one to open it.' : calm ? 'Drag to turn the room.' : 'Scroll to step back, drag to turn the room.'}</p></div>
      {plain ? (
        <ul className="room-flat">{items.map((x) => <li key={x.key}><Link to={`/premium/${x.key}`} aria-label={x.title}><img src={smallOf(x)} alt="" loading="lazy" width={400} height={250} /></Link></li>)}</ul>
      ) : (
        <div className="room-stage" ref={stage}
          tabIndex={0} role="group" aria-roledescription="wall of designs" aria-label={d ? `${d.title}. Press Enter to open.` : `All ${lib.total.pieces} designs. Use the arrow keys to walk along them and Enter to open one.`}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return;
            const way = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[e.key];
            if (way) { e.preventDefault(); scene.current?.walk(...way); } else if (e.key === 'Enter' && up >= 0) open(up); else if (e.key === 'Escape') scene.current?.leave();
          }}
          onPointerDown={(e) => { if (e.button || (e.target as HTMLElement).closest('.room-bar, .room-tag a')) return; drag.current = { x: e.clientX, y: e.clientY, last: e.clientX, moved: false, id: e.pointerId }; }}
          onPointerMove={(e) => {
            const g = drag.current;
            if (g && g.id === e.pointerId) {
              if (!g.moved && Math.abs(e.clientX - g.x) > 7) { g.moved = true; stage.current!.classList.add('is-turning'); stage.current!.setPointerCapture(e.pointerId); }
              if (g.moved) { scene.current?.turn(e.clientX - g.last); g.last = e.clientX; return; }
            }
            if (e.pointerType !== 'mouse') return;
            if ((e.target as HTMLElement).closest('.room-bar')) scene.current?.leave(); else { setTouch(false); scene.current?.point(...at(e)); }
          }}
          onPointerUp={(e) => {
            const g = drag.current; drag.current = null; stage.current!.classList.remove('is-turning'); if (!g) return;
            if (g.moved) { scene.current?.letGo(); return; }
            if (e.pointerType === 'mouse') { if (up >= 0) open(up); } else { const before = up; setTouch(true); const hit = scene.current?.point(...at(e), true) ?? -1; if (hit >= 0 && hit === before) open(hit); }
          }}
          onPointerCancel={() => { if (drag.current?.moved) scene.current?.letGo(); drag.current = null; stage.current?.classList.remove('is-turning'); }}
          onPointerLeave={(e) => { if (e.pointerType === 'mouse' && !drag.current) scene.current?.leave(); }}
          onBlur={() => { if (!touch) scene.current?.leave(); }}>
          {LEVELS.map((m) => <span key={m} className="room-group" ref={(el) => { groupEls.current[m] = el; }} aria-hidden="true">{MOTION_NAME[m]} <i>{items.filter((x) => x.motion === m).length}</i></span>)}
          <div className={`room-tag glass${d ? ' is-on' : ''}`} ref={tagEl} aria-live="polite">{d && <><b>{d.title}</b>{touch ? <><span><CreditLine credit={d.credit} /></span><Link to={`/premium/${d.key}`} className="room-open" onClick={(e) => { e.preventDefault(); open(up); }}>Open</Link></> : <span>Idea from {d.credit?.site?.name ?? (d.credit?.reel ? `a reel${d.credit.reel.by ? ` by @${d.credit.reel.by}` : ''}` : 'a creator site')}</span>}</>}</div>
          <div className="room-bar" ref={bar} role="group" aria-label="How to hang the wall"><span>Hang them</span>{ORDERS.map(([id, name]) => <button key={id} type="button" aria-pressed={order === id} onClick={() => choose(id)}>{name}</button>)}</div>
        </div>
      )}
    </section>
  );
}
