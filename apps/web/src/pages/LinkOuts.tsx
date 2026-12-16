import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, atLeast } from '../api.ts';
import { useSession } from '../session.tsx';
import { ErrorBox, SearchIcon, Status, useDebounced, useLoad } from '../ui.tsx';

interface LinkPreview { image: string | null; embed: string | null; frameable: boolean; checked_at?: string; note?: string }
interface LinkCard { id: string; name: string; url: string; site: string; author: string | null; description: string; tags: string[]; credit: string | null; preview?: LinkPreview; status?: string }

const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : null);

/**
 * Discover: good UI on other sites that we may not copy. Each card is our own short note and a link to
 * the original; nothing of theirs (code, previews, pictures or their wording) is shown here.
 */
export function LinkOuts() {
  const { user } = useSession();
  const curator = atLeast(user, 'curator');
  const [query, setQuery] = useState('');
  const q = useDebounced(query.trim());
  const res = useLoad<{ items: LinkCard[]; total: number }>(() => api('/discover', { query: { query: q || undefined, include_unapproved: curator || undefined } }), [q, curator]);
  const items = res.data?.items ?? [];
  const [live, setLive] = useState<LinkCard | null>(null);
  const [checking, setChecking] = useState(false);
  const checkAll = async () => { setChecking(true); try { await api('/discover/previews', { method: 'POST', body: {} }); await res.reload(); } finally { setChecking(false); } };
  return (
    <div className="linkouts">
      <header className="gallery-head">
        <p className="eyebrow">Discover</p>
        <h1>Good UI from around the web</h1>
        <p className="lead">Work by other people that we may not copy. Each card has a short note in our words and a link to the original on its own site. To use it, follow its own licence there.</p>
        <form className="searchbar" role="search" onSubmit={(e) => e.preventDefault()}>
          <SearchIcon />
          <input type="search" placeholder="Search by name, site or author" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search Discover" />
        </form>
        <p className="muted small">Pictures and live views load from the creator's own site; we keep no copy. Want something you can copy? <Link to="/components">Our library</Link> has components with open licences and credit.</p>
        {curator && <p><button type="button" className="secondary" onClick={checkAll} disabled={checking}>{checking ? 'Checking…' : 'Check previews for new links'}</button></p>}
      </header>
      <ErrorBox error={res.error} />
      {res.loading && !res.data ? <div className="lgrid" role="status" aria-label="Loading">{Array.from({ length: 6 }, (_, i) => <div key={i} className="sk sk-block" />)}</div>
        : items.length ? (
          <ul className="lgrid">
            {items.map((c) => <LinkCardView key={c.id} c={c} curator={curator} onLive={setLive} onChecked={res.reload} />)}
          </ul>
        ) : <p className="empty">{q ? `Nothing in Discover matches “${q}”.` : 'Nothing in Discover yet.'}</p>}
      {live && <LiveView c={live} onClose={() => setLive(null)} />}
      {curator && <AddLinkOut onAdded={res.reload} />}
    </div>
  );
}

const who = (c: LinkCard) => c.author || c.site;
const canShowLive = (c: LinkCard) => !!(c.preview?.embed || (c.preview?.frameable && /^https:\/\//.test(c.url)));

function LinkCardView({ c, curator, onLive, onChecked }: { c: LinkCard; curator: boolean; onLive: (c: LinkCard) => void; onChecked: () => void }) {
  const href = safeUrl(c.url);
  const [imgOk, setImgOk] = useState(true);
  const [busy, setBusy] = useState(false);
  const img = c.preview?.image && /^https?:\/\//.test(c.preview.image) && imgOk ? c.preview.image : null;
  const check = async () => { setBusy(true); try { await api(`/discover/${encodeURIComponent(c.id)}/preview`, { method: 'POST', body: {} }); onChecked(); } finally { setBusy(false); } };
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
      <p className="lcard-text">{c.description}</p>
      {href && (
        <div className="lcard-cta">
          <span className="muted small">Like this? Get it from {who(c)}.</span>
          <a className="button lcard-link" href={href} target="_blank" rel="noreferrer noopener nofollow">Get it on {c.site} <span aria-hidden="true">↗</span></a>
        </div>
      )}
      {curator && (
        <p className="muted small lcard-admin">
          {c.preview?.checked_at ? (c.preview.note ?? (img ? 'Share image found.' : 'No share image.')) + (c.preview.frameable ? ' Live view allowed.' : '') : 'Preview not checked yet.'}{' '}
          <button type="button" className="link" onClick={check} disabled={busy}>{busy ? 'Checking…' : 'Check again'}</button>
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
