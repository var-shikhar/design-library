import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ErrorBox } from '../ui.tsx';
import { CreditLine, posterOf, strip, useLibrary, WallSkeleton, type Library, type Piece } from '../studio.tsx';
import { CopyButton } from '../copy.tsx';
import { MOST, setPicked } from '../compare.tsx';

const PHONE = { light: 'Light', medium: 'Medium', heavy: 'Heavy' } as const;
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/**
 * Up to four designs side by side. Moving across one picture plays them all through the same step, so the eye compares
 * like with like. What they share is said once; the table holds only what sets them apart.
 */
export function Compare() {
  const { data: lib, error } = useLibrary();
  const [params, setParams] = useSearchParams();
  const asked = params.get('with') ?? '';
  const items = useMemo(() => [...new Set(asked.split(','))].map((k) => lib?.byKey.get(k)).filter((d): d is Piece => !!d).slice(0, MOST), [asked, lib]);
  useEffect(() => { if (lib && items.length) setPicked(items.map((d) => d.key)); }, [lib, items]);
  if (error) return <ErrorBox error={error} />;
  if (!lib) return <WallSkeleton />;
  const drop = (key: string) => { const left = items.filter((d) => d.key !== key).map((d) => d.key); setPicked(left); setParams(left.length ? { with: left.join(',') } : {}, { replace: true }); };
  if (items.length < 2) {
    return <div className="nothing"><h1>{items.length ? 'Pick one more to compare.' : 'Nothing to compare yet.'}</h1><p>On the wall, press the corner of a picture to put it beside others, up to {MOST}. <Link to="/premium">Back to the wall</Link></p></div>;
  }
  return <Table items={items} lib={lib} onDrop={drop} />;
}

function Table({ items, lib, onDrop }: { items: Piece[]; lib: Library; onDrop: (key: string) => void }) {
  const [stage, setStage] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const [front, setFront] = useState(items[0]!.key);
  const on = items.some((d) => d.key === front) ? front : items[0]!.key;
  const facts: { name: string; more?: boolean; of: (d: Piece) => string }[] = [
    { name: 'Good for', of: (d) => d.guide?.use_for ?? '' },
    { name: 'Leave it when', of: (d) => d.guide?.avoid_when ?? '' },
    { name: 'It answers to', of: (d) => d.interaction },
    { name: 'Motion', of: (d) => (d.motion ? cap(d.motion) : '') },
    { name: 'Weight on phones', of: (d) => (d.guide ? PHONE[d.guide.phone_cost] : '') },
    { name: 'Fits as', more: true, of: (d) => lib.sections.filter((s) => s.pieces.includes(d.key)).map((s) => s.name).join(', ') },
    { name: 'Built with', more: true, of: (d) => d.built_with.join(', ') },
    { name: 'Why the layout works', more: true, of: (d) => d.layout_why ?? 'Not written up yet.' },
  ];
  const rows = facts.filter((r) => items.some((d) => r.of(d)));
  const shared = rows.filter((r) => new Set(items.map(r.of)).size === 1);
  const apart = rows.filter((r) => !shared.includes(r));
  const play = (e: React.PointerEvent) => { if (e.pointerType !== 'mouse') return; const r = e.currentTarget.getBoundingClientRect(); setStage(Math.min(3, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * 4)))); };
  return (
    <div className={`compare compare-${items.length}`} style={{ '--n': items.length } as React.CSSProperties}>
      <nav className="bench-nav" aria-label="Comparison"><Link to="/premium" onClick={(e) => { if (history.state?.idx > 0) { e.preventDefault(); history.back(); } }}>← Back to the wall</Link></nav>
      <header className="compare-top">
        <h1>{items.length === 2 ? 'Two' : items.length === 3 ? 'Three' : 'Four'} side by side</h1>
        <div className="steps" role="group" aria-label="Play every design to the same step">
          <span>Step</span>{[0, 1, 2, 3].map((n) => <button key={n} type="button" aria-pressed={stage === n} onClick={() => setStage(stage === n ? null : n)}>{n + 1}</button>)}
        </div>
      </header>
      <div className="flip" role="group" aria-label="Design in front">{items.map((d) => <button key={d.key} type="button" aria-pressed={d.key === on} onClick={() => setFront(d.key)}><img src={posterOf(d)} alt="" width={1600} height={1000} /><span>{d.title}</span></button>)}</div>
      <div className="beside">
        {items.map((d) => {
          const steps = strip(d);
          return (
            <figure key={d.key} className={d.key === on ? 'is-front' : ''}>
              <Link to={`/premium/${d.key}`} className="print-sheet" onPointerMove={play} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setStage(null); }} aria-label={`Open ${d.title}`}>
                <img src={posterOf(d)} alt="" width={1600} height={1000} />
                {steps.map((f, n) => <img key={f} className={stage === n ? 'step is-on' : 'step'} src={f} alt="" width={800} height={500} />)}
              </Link>
              <figcaption>
                <h2><Link to={`/premium/${d.key}`}>{d.title}</Link></h2>
                <p><CreditLine credit={d.credit} /></p>
                <div className="beside-do">
                  <CopyButton from={`/api/v1/premium/${encodeURIComponent(d.key)}/context`} title="A Markdown brief for a coding agent: guide, steps, credit and the code">Copy for AI</CopyButton>
                  <button type="button" className="link" onClick={() => onDrop(d.key)} aria-label={`Take ${d.title} off`}>Take off</button>
                </div>
              </figcaption>
            </figure>
          );
        })}
      </div>
      {shared.length > 0 && <p className="same">The same for {items.length === 2 ? 'both' : 'all'}: {shared.map((r) => `${r.name.toLowerCase()} ${r.of(items[0]!).toLowerCase()}`).join('; ')}.</p>}
      <table className={all ? 'apart is-all' : 'apart'}>
        <thead><tr><td />{items.map((d) => <th key={d.key} scope="col">{d.title}</th>)}</tr></thead>
        <tbody>{apart.map((r) => <tr key={r.name} className={r.more ? 'apart-more' : undefined}><th scope="row">{r.name}</th>{items.map((d) => <td key={d.key} data-name={d.title}>{r.of(d)}</td>)}</tr>)}</tbody>
      </table>
      {!all && apart.some((r) => r.more) && <button type="button" className="secondary apart-all" onClick={() => setAll(true)}>Show everything</button>}
    </div>
  );
}
