import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, atLeast } from '../api.ts';
import { useSession } from '../session.tsx';
import { ErrorBox, SearchIcon, Status, useDebounced, useNearEnd } from '../ui.tsx';

interface LinkPreview { image: string | null; embed: string | null; frameable: boolean; checked_at?: string; note?: string }
interface LinkCard { id: string; name: string; url: string; site: string; author: string | null; description: string; tags: string[]; credit: string | null; found_on?: { name: string; url: string } | null; preview?: LinkPreview; style?: { line: string } | null; status?: string }
const PAGE = 60;

const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : null);

/**
 * Discover: good UI on other sites that we may not copy. Each card is our own short note and a link to
 * the original; nothing of theirs (code, previews, pictures or their wording) is shown here.
 */
export function LinkOuts() {
  const { user } = useSession();
  const curator = atLeast(user, 'curator');
  const [params, setParams] = useSearchParams();
  const motion = params.get('motion') === '1';
  const [query, setQuery] = useState('');
  const q = useDebounced(query.trim());
  const res = useDiscoverList(q, curator, motion);
  const items = res.data?.items ?? [];
  const total = res.data?.total ?? items.length;
  const hasMore = items.length > 0 && total > items.length;
  const endRef = useNearEnd(res.more, hasMore && !res.error, items.length);
  const [live, setLive] = useState<LinkCard | null>(null);
  const [checking, setChecking] = useState<string | null>(null);
  // The server checks a few links per call, so keep asking until none are left (or a safe cap is reached).
  const checkAll = async () => {
    setChecking('Checking…');
    try {
      let done = 0;
      for (let round = 0; round < 20; round++) {
        const r = await api<{ checked: unknown[] }>('/discover/previews', { method: 'POST', body: {} });
        if (!r.checked?.length) break;
        done += r.checked.length;
        setChecking(`Checked ${done}…`);
      }
      await res.reload();
    } finally { setChecking(null); }
  };
  const drafts = items.filter((c) => c.status === 'pending_review');
  const [approving, setApproving] = useState<string | null>(null);
  const approveShown = async () => {
    if (!window.confirm(`Approve the ${drafts.length} waiting cards shown on this page? They become public in Discover.`)) return;
    try {
      for (let i = 0; i < drafts.length; i++) {
        setApproving(`Approving ${i + 1} of ${drafts.length}…`);
        await api(`/reviews/${encodeURIComponent(drafts[i]!.id)}/approve`, { method: 'POST', body: {} });
      }
    } finally { setApproving(null); await res.reload(); }
  };
  return (
    <div className="linkouts">
      <header className="gallery-head">
        <p className="eyebrow">Discover</p>
        <h1>Good UI from around the web</h1>
        <p className="lead">Work by other people that we may not copy. Each card has a short note in our words and a link to the original on its own site. To use it, follow its own licence there.</p>
        <form className="searchbar" role="search" onSubmit={(e) => e.preventDefault()}>
          <SearchIcon />
          <input type="search" placeholder="Search by name, site, author or style" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search Discover" />
        </form>
        <div className="gallery-filters" role="group" aria-label="Filters">
          <button type="button" className={motion ? 'chip on' : 'chip'} aria-pressed={motion}
            onClick={() => { const n = new URLSearchParams(params); if (motion) n.delete('motion'); else n.set('motion', '1'); setParams(n, { replace: true }); }}>
            With motion
          </button>
        </div>
        <p className="muted small">Pictures and live views load from the creator's own site; we keep no copy. Want something you can copy? <Link to="/components">Our library</Link> has components with open licences and credit.</p>
        {curator && (
          <p className="lcard-tools">
            <button type="button" className="secondary" onClick={checkAll} disabled={!!checking}>{checking ?? 'Check previews for new links'}</button>{' '}
            {drafts.length > 0 && <button type="button" className="secondary" onClick={approveShown} disabled={!!approving}>{approving ?? `Approve the ${drafts.length} waiting cards shown`}</button>}
          </p>
        )}
      </header>
      <ErrorBox error={res.error} />
      {res.loading && !res.data ? <div className="lgrid" role="status" aria-label="Loading">{Array.from({ length: 6 }, (_, i) => <div key={i} className="sk sk-block" />)}</div>
        : items.length ? (
          <ul className="lgrid">
            {items.map((c) => <LinkCardView key={c.id} c={c} curator={curator} onLive={setLive} onChecked={res.reload} />)}
          </ul>
        ) :<p className="empty">{q ? `Nothing in Discover matches “${q}”.` : 'Nothing in Discover yet.'}</p>}
      {hasMore && (
        <div className="lmore" ref={endRef}>
          {res.loading ? <span className="muted small" role="status">Loading more… ({items.length} of {total})</span>
            : <button type="button" className="secondary" onClick={res.more}>Show more ({items.length} of {total})</button>}
        </div>
      )}
      {live && <LiveView c={live} onClose={() => setLive(null)} />}
      {curator && <AddLinkOut onAdded={res.reload} />}
    </div>
  );
}

/**
 * Discover's cards, a page at a time. Scrolling near the end adds the next page; a reload keeps as many
 * cards as are shown (in requests of up to 200, the API's limit), so a curator's place is kept.
 */
function useDiscoverList(q: string, curator: boolean, motion = false) {
  const [data, setData] = useState<{ items: LinkCard[]; total: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const run = useRef(0);
  const load = useCallback(async (from: number, count: number, replace: boolean) => {
    const id = ++run.current;
    setLoading(true);
    try {
      let got: LinkCard[] = [];
      let total = 0;
      for (let off = from; off < from + count; off += 200) {
        const limit = Math.min(200, from + count - off);
        const r = await api<{ items: LinkCard[]; total: number }>('/discover', { query: { query: q || undefined, include_unapproved: curator || undefined, motion: motion || undefined, limit, offset: off } });
        if (id !== run.current) return;
        got = got.concat(r.items);
        total = r.total;
        if (r.items.length < limit) break;
      }
      setData((d) => {
        const base = replace || !d ? [] : d.items;
        const seen = new Set(base.map((c) => c.id));
        return { items: base.concat(got.filter((c) => !seen.has(c.id))), total };
      });
      setError(null);
    } catch (e) {
      if (id === run.current) setError(e as Error);
    }
    if (id === run.current) setLoading(false);
  }, [q, curator, motion]);
  useEffect(() => { setData(null); void load(0, PAGE, true); }, [load]);
  const shown = data?.items.length ?? 0;
  const more = useCallback(() => {
    if (!loading && data && shown < data.total) void load(shown, PAGE, false);
  }, [loading, data, shown, load]);
  const reload = useCallback(() => load(0, Math.max(PAGE, shown), true), [load, shown]);
  return { data, loading, error, more, reload };
}

const who = (c: LinkCard) => c.author || c.site;
const canShowLive = (c: LinkCard) => !!(c.preview?.embed || (c.preview?.frameable && /^https:\/\//.test(c.url)));

function LinkCardView({ c, curator, onLive, onChecked }: { c: LinkCard; curator: boolean; onLive: (c: LinkCard) => void; onChecked: () => void }) {
  const href = safeUrl(c.url);
  const [imgOk, setImgOk] = useState(true);
  const [busy, setBusy] = useState(false);
  const img = c.preview?.image && /^https?:\/\//.test(c.preview.image) && imgOk ? c.preview.image : null;
  const check = async () => { setBusy(true); try { await api(`/discover/${encodeURIComponent(c.id)}/preview`, { method: 'POST', body: {} }); onChecked(); } finally { setBusy(false); } };
  const approve = async () => { setBusy(true); try { await api(`/reviews/${encodeURIComponent(c.id)}/approve`, { method: 'POST', body: {} }); onChecked(); } finally { setBusy(false); } };
  return (
    <li className="lcard">
      <div className="lcard-shot">
        {img
          ? <img src={img} alt={`${c.name}, as shown on ${c.site}`} loading="lazy" referrerPolicy="no-referrer" decoding="async" onError={() => setImgOk(false)} />
          : c.preview?.embed
            ? <iframe className="lcard-embed" src={c.preview.embed} title={`${c.name} on ${c.site}`} loading="lazy" referrerPolicy="no-referrer"
                sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" />
            : <div className="lcard-noshot"><span>{c.site}</span></div>}
        {canShowLive(c) && <button type="button" className="tile-btn lcard-live" onClick={() => onLive(c)}>See it live</button>}
      </div>
      <div className="lcard-top">
        <span className="lcard-site">{c.site}</span>
        {c.status && <Status value={c.status} />}
      </div>
      <h2 className="lcard-name">{c.name}</h2>
      {c.author && <p className="lcard-by">by {c.author}</p>}
      {c.found_on && safeUrl(c.found_on.url) && (
        <p className="lcard-found muted small">Found on <a href={c.found_on.url} target="_blank" rel="noreferrer noopener nofollow">{c.found_on.name} <span aria-hidden="true">↗</span></a></p>
      )}
      <p className="lcard-text">{c.style?.line ?? c.description}</p>
      {href && (
        <div className="lcard-cta">
          {c.found_on
            ? <span className="muted small">A reference only: see the design on its own site.</span>
            : <span className="muted small">Like this? Get it from {who(c)}.</span>}
          <a className="button lcard-link" href={href} target="_blank" rel="noreferrer noopener nofollow">{c.found_on ? 'Visit' : 'Get it on'} {c.site} <span aria-hidden="true">↗</span></a>
        </div>
      )}
      {curator && (
        <p className="muted small lcard-admin">
          {c.preview?.checked_at ? (c.preview.note ?? (img ? 'Share image found.' : 'No share image.')) + (c.preview.frameable ? ' Live view allowed.' : '') : 'Preview not checked yet.'}{' '}
          <button type="button" className="link" onClick={check} disabled={busy}>{busy ? 'Working…' : 'Check again'}</button>
          {c.status === 'pending_review' && <>{' · '}<button type="button" className="link" onClick={approve} disabled={busy}>Approve</button></>}
        </p>
      )}
    </li>
  );
}

/**
 * The original, live from its own site: CodePen's official embed, or the page itself when it allows
 * other sites to frame it. It loads only when someone asks, in a sandbox, and sends no referrer.
 */
function LiveView({ c, onClose }: { c: LinkCard; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal?.(); }, []);
  const src = c.preview?.embed ?? (c.preview?.frameable ? safeUrl(c.url) : null);
  const href = safeUrl(c.url);
  return (
    <dialog ref={ref} className="live-dialog" onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-label={`${c.name}, live from ${c.site}`}>
      <div className="live-head">
        <div><b>{c.name}</b> <span className="muted">· live from {c.site}{c.author ? `, by ${c.author}` : ''}</span></div>
        <div className="buttons">
          {href && <a className="button small-button" href={href} target="_blank" rel="noreferrer noopener nofollow">Get it from {who(c)} ↗</a>}
          <button type="button" className="secondary small-button" onClick={() => ref.current?.close()}>Close</button>
        </div>
      </div>
      {src
        ? <iframe className="live-frame" src={src} title={`${c.name} on ${c.site}`} loading="lazy" referrerPolicy="no-referrer"
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" allow="" />
        : <p className="empty">This site does not allow a live view here. Open it on {c.site}.</p>}
      <p className="muted small live-foot">Shown from {c.site}. We host no copy; to use it, follow the creator's own terms.</p>
    </dialog>
  );
}

function AddLinkOut({ onAdded }: { onAdded: () => void }) {
  const [form, setForm] = useState({ name: '', url: '', author: '', description: '', tags: '' });
  const [error, setError] = useState<unknown>(null);
  const [done, setDone] = useState('');
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(null); setDone('');
    try {
      const r = await api('/discover', { body: {
        name: form.name, url: form.url, author: form.author || undefined, description: form.description,
        tags: form.tags.split(',').map((t) => t.trim().toLowerCase().replace(/\s+/g, '-')).filter(Boolean),
      } });
      setDone(`Added ${r.id ?? ''}. It waits in the review queue before it shows to visitors.`);
      setForm({ name: '', url: '', author: '', description: '', tags: '' });
      onAdded();
    } catch (err) { setError(err); }
  };
  return (
    <section className="panel" aria-labelledby="add-link">
      <h2 id="add-link">Add a link</h2>
      <p className="muted small">Write the description in your own words. Do not paste the original's text, code or pictures. The link goes through review like every other entry.</p>
      <form className="form form-grid" onSubmit={submit}>
        <label>Name<input required maxLength={200} value={form.name} onChange={set('name')} /></label>
        <label>Link to the original<input required type="url" placeholder="https://" value={form.url} onChange={set('url')} /></label>
        <label>Author or studio<input maxLength={200} value={form.author} onChange={set('author')} /></label>
        <label>Tags, comma separated<input value={form.tags} onChange={set('tags')} placeholder="buttons, animation" /></label>
        <label className="wide">Our description<textarea required minLength={10} maxLength={600} rows={3} value={form.description} onChange={set('description')} /></label>
        <div className="wide"><button type="submit">Add to review</button></div>
      </form>
      {done && <p className="notice" role="status">{done}</p>}
      <ErrorBox error={error} />
    </section>
  );
}
