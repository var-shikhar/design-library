/** Designs put side by side: which ones are picked, the button that picks one, and the tray that holds them. */
import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import PRINTS from './prints.json';

export const MOST = 4;
const KEY = 'studio-compare';
let picked: string[] = (() => { try { return (sessionStorage.getItem(KEY) ?? '').split(' ').filter(Boolean).slice(0, MOST); } catch { return []; } })();
const heard = new Set<() => void>();
export function setPicked(next: string[]) {
  picked = [...new Set(next)].slice(0, MOST);
  try { sessionStorage.setItem(KEY, picked.join(' ')); } catch { /* storage may be blocked */ }
  for (const f of heard) f();
}
export const usePicked = () => useSyncExternalStore((f) => { heard.add(f); return () => { heard.delete(f); }; }, () => picked);
export const togglePicked = (key: string) => setPicked(picked.includes(key) ? picked.filter((k) => k !== key) : [...picked, key]);
export const compareLink = (keys: string[]) => `/compare?with=${keys.join(',')}`;

/** The corner button on a print: put this design beside others. */
export function PickButton({ id, title, words = false }: { id: string; title: string; words?: boolean }) {
  const all = usePicked();
  const on = all.includes(id);
  const full = !on && all.length >= MOST;
  const say = on ? 'In your comparison' : full ? `${MOST} at most` : 'Compare';
  return (
    <button type="button" className={words ? 'secondary pick-words' : `pick glass${on ? ' is-on' : ''}`} aria-pressed={on} disabled={full} title={say} aria-label={words ? undefined : `Compare ${title}`} onClick={() => togglePicked(id)}>
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">{on ? <path d="M4 10.5 8.2 15 16 5.5" /> : <path d="M10 3.5v13M3.5 10h13" />}</svg>
      {words && <span>{say}</span>}
    </button>
  );
}

const face = (k: string) => ((PRINTS as Record<string, number>)[k] ? `/prints/${k}-small.webp` : `/frames/${k}-2.jpg`);
/** What is picked so far, floating above the page, with the way to see them side by side. */
export function CompareTray() {
  const all = usePicked();
  if (!all.length) return null;
  return (
    <aside className="picked glass" aria-label="Designs to compare">
      <ul>{all.map((k) => <li key={k}><button type="button" onClick={() => togglePicked(k)} aria-label={`Take ${k.replace(/-/g, ' ')} off`} title="Take off"><img src={face(k)} alt="" width={400} height={250} /><span aria-hidden="true">×</span></button></li>)}</ul>
      {all.length > 1 ? <Link className="button" to={compareLink(all)}>Compare {all.length}</Link> : <span className="picked-hint" role="status">Pick one more to compare</span>}
      <button type="button" className="link" onClick={() => setPicked([])}>Clear</button>
    </aside>
  );
}
