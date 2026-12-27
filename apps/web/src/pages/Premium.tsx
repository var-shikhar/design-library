import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { api } from '../api.ts';
import { ErrorBox, useLoad } from '../ui.tsx';
import { askFrom, askTo, best, Brief, fits, isAsking, openingPieces, rehang, sectionPhrase, splitTitle, useLibrary, Wall, WallSkeleton, WordSearch, type Ask, type Piece, type Sample } from '../studio.tsx';

const VIEW_KEY = 'studio-view';
/** The order of the wall a visitor is looking at, so "next" on a piece's page follows it. */
export const rememberWall = (keys: string[]) => { try { sessionStorage.setItem('studio-wall', keys.join(' ')); } catch { /* storage may be blocked */ } };

/**
 * Premium: the wall. The brief at the top narrows it; every filter lives in the address (?q ?section ?type ?motion
 * ?pattern ?for), so a wall can be shared and older links still open the same thing.
 */
export function Premium() {
  const { data: lib, error } = useLibrary();
  const [params, setParams] = useSearchParams();
  const ask = useMemo(() => askFrom(params), [params]);
  const setAsk = (a: Ask) => { const go = () => setParams(askTo(a), { replace: true }); if (a.q !== ask.q || document.querySelector('.float')) go(); else rehang(go); };
  // A choice begun on the home page carries on here with its strip still open.
  const from = useLocation().state as { open?: string } | null;
  const [open, setOpen] = useState<string | null>(from?.open ?? null);
  const [kept, setDense] = useState<boolean | null>(() => { try { const v = localStorage.getItem(VIEW_KEY); return v ? v === 'contact' : null; } catch { return null; } });
  // On a phone, an answer hangs two to a row, so several can be compared at a glance, unless the visitor prefers the wall.
  const phone = useMedia('(max-width: 760px)');
  const dense = kept ?? (phone && isAsking(ask));
  const view = (d: boolean) => { rehang(() => setDense(d)); try { localStorage.setItem(VIEW_KEY, d ? 'contact' : 'wall'); } catch { /* storage may be blocked */ } };

  // Words are ranked by the library's own search, best first; near misses come back marked weak and hang apart.
  const [found, setFound] = useState<{ q: string; keys: { key: string; weak?: boolean }[] } | null>(null);
  const [searchError, setSearchError] = useState<Error | null>(null);
  useEffect(() => {
    if (!ask.q) { setFound(null); setSearchError(null); return; }
    let live = true;
    api<{ items: { key: string; weak?: boolean }[] }>('/premium', { query: { need: ask.q, limit: 100 } })
      .then((r) => { if (live) { setFound({ q: ask.q, keys: r.items }); setSearchError(null); } }, (e) => { if (live) setSearchError(e as Error); });
    return () => { live = false; };
  }, [ask.q]);

  const { base, near } = useMemo(() => {
    if (!lib) return { base: [] as Piece[], near: [] as Piece[] };
    if (!ask.q || !found) return { base: lib.items, near: [] as Piece[] };
    const pick = (weak: boolean) => found.keys.filter((k) => !!k.weak === weak).map((k) => lib.byKey.get(k.key)).filter((d): d is Piece => !!d);
    return { base: pick(false), near: pick(true) };
  }, [lib, ask.q, found]);
  const shown = useMemo(() => (lib ? best(base.filter(fits(lib, ask)), ask.q ? '' : ask.section || ask.type) : []), [lib, base, ask]);
  const nearShown = useMemo(() => (lib ? near.filter(fits(lib, ask)) : []), [lib, near, ask]);
  useEffect(() => { if (lib) rememberWall(shown.map((d) => d.key)); }, [lib, shown]);

  const pattern = lib?.patterns.find((p) => p.id === ask.pattern);
  const level = lib?.motion.find((m) => m.id === ask.motion);
  const searching = !!ask.q && found?.q !== ask.q && !searchError;
  return (
    <div className="studio">
      <header className="ask">
        <h1 className="ask-line">{lib ? `${lib.total.pieces} designs of our own, each in seven looks, with the code.` : 'Designs of our own, each in seven looks, with the code.'}</h1>
        <Brief lib={lib} ask={ask} base={ask.q && found ? base : undefined} onAsk={setAsk} open={open} onOpen={setOpen} tally={lib && !searching ? <><b>{shown.length}</b> {shown.length === 1 ? 'design' : 'designs'}</> : undefined} />
        <WordSearch value={ask.q} onChange={(q) => setAsk({ ...ask, q })} label="Search Premium in your own words" placeholder="Or say it in your own words" />
      </header>
      <ErrorBox error={error ?? searchError} />
      {ask.site && <SitesFor site={ask.site} />}
      <div className="wall-bar" data-results>
        <p aria-live="polite">
          {!lib || searching ? 'Looking…' : <span><b>{shown.length}</b> {shown.length === 1 ? 'design' : 'designs'}{isAsking(ask) ? (ask.q ? ', best match first' : shown.length === 1 ? ' fits' : ' fit') : ' on the wall'}</span>}
          {isAsking(ask) && <button type="button" className="link" onClick={() => setAsk({ q: '', section: '', type: '', motion: '', pattern: '', site: '' })}>Start over</button>}
        </p>
        <div className="view" role="group" aria-label="How to hang the designs">
          <button type="button" aria-pressed={!dense} onClick={() => view(false)}>Wall</button>
          <button type="button" aria-pressed={dense} onClick={() => view(true)}>Contact sheet</button>
        </div>
      </div>
      {pattern && <p className="aside">{pattern.idea} {pattern.why}</p>}
      {!pattern && level && <p className="aside">{level.what}</p>}
      {!lib ? !error && (isAsking(ask) || dense ? <WallSkeleton /> : <Wall items={openingPieces} label="Designs" />) : shown.length > 0 ? <Wall items={shown} dense={dense} label="Designs" />
        : !searching && <NothingFits ask={ask} onAsk={setAsk} count={(a) => base.filter(fits(lib, a)).length} what={sectionPhrase(lib.sections.find((s) => s.id === ask.section))} />}
      {nearShown.length > 0 && (
        <section className="near" aria-labelledby="near"><h2 id="near">Close, but not a match</h2><Wall items={nearShown} dense label="Near misses" /></section>
      )}
      <p className="wall-end">Looking for real sites to study? <Link to="/discover">Discover</Link> links to over two thousand. For whole pages of ours, see the <Link to="/sample-sites">sample sites</Link>.</p>
    </div>
  );
}

function useMedia(q: string): boolean {
  const [on, setOn] = useState(() => matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q); const f = () => setOn(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [q]);
  return on;
}

/** When someone names their business, whole sample sites for it come first: they show the pieces at work together. */
function SitesFor({ site }: { site: string }) {
  const res = useLoad(() => api<{ items: Sample[] }>('/premium/samples', { query: { industry: site } }), [site]);
  const items = (res.data?.items ?? []).slice(0, 3);
  if (!items.length) return null;
  return (
    <div className="sites-for">
      <span>Whole sites for {site}</span>
      {items.map((s) => <a key={s.id} href={s.url} target="_blank" rel="noopener">{s.thumb && <img src={s.thumb} alt="" width={120} height={75} loading="lazy" />}<b>{splitTitle(s.title)[0]}</b></a>)}
      <Link to="/sample-sites">All sample sites</Link>
    </div>
  );
}

/** Nothing fits everything asked for: offer each condition to let go, with what that would give. */
function NothingFits({ ask, onAsk, count, what }: { ask: Ask; onAsk: (a: Ask) => void; count: (a: Ask) => number; what: string }) {
  const ways: [string, Ask][] = [];
  if (ask.motion) ways.push([`${what[0]!.toUpperCase()}${what.slice(1)} with any motion`, { ...ask, motion: '', site: '' }]);
  if (ask.section || ask.type) ways.push([`Anything${ask.motion ? ` with ${ask.motion} motion` : ''}`, { ...ask, section: '', type: '' }]);
  if (ask.pattern) ways.push(['Any design idea', { ...ask, pattern: '' }]);
  if (ask.q) ways.push([`Without “${ask.q}”`, { ...ask, q: '' }]);
  return (
    <div className="nothing">
      <h2>Nothing on the wall fits all of that yet.</h2>
      <ul>{ways.filter(([, a]) => ask.q !== a.q || count(a) > 0).map(([label, a]) => <li key={label}><button type="button" className="secondary" onClick={() => onAsk(a)}>{label}{ask.q === a.q && <i>{count(a)}</i>}</button></li>)}</ul>
    </div>
  );
}
