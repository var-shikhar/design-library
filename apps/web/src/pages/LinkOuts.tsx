import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, atLeast } from '../api.ts';
import { useSession } from '../session.tsx';
import { ErrorBox, Status, useNearEnd } from '../ui.tsx';
import { Out, WordSearch } from '../studio.tsx';
import { Chooser } from '../chooser.tsx';

interface LinkPreview { image: string | null; embed: string | null; frameable: boolean; checked_at?: string; note?: string }
export interface LinkCard { id: string; name: string; url: string; site: string; author: string | null; description: string; tags: string[]; credit: string | null; found_on?: { name: string; url: string } | null; preview?: LinkPreview; style?: { line: string } | null; status?: string }
const PAGE = 60;

const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : null);

/** The kinds of site and the looks a visitor can ask for, as the words the style notes use. */
const KINDS = [['online shop', 'online shops'], ['SaaS product', 'SaaS products'], ['agency or studio', 'agencies and studios'], ['portfolio', 'portfolios'], ['creative', 'creative projects'], ['finance product', 'finance products'], ['app', 'apps']] as const;
const LOOKS = [['light theme', 'with a light theme'], ['dark theme', 'with a dark theme'], ['serif type', 'set in serif type'], ['editorial', 'with an editorial feel'], ['photo-led', 'led by photos'], ['3D', 'made in 3D']] as const;

/**
 * Discover: good UI on other sites that we may not copy. Each print shows the site's own share picture from its own
 * server, a line in our words and a link to the original; nothing of theirs is kept here.
 */
export function LinkOuts() {
  const { user } = useSession();
  const curator = atLeast(user, 'curator');
  const [params, setParams] = useSearchParams();
  const get = (k: string) => params.get(k) ?? '';
  const set = (patch: Record<string, string>) => { const n = new URLSearchParams(params); for (const [k, v] of Object.entries(patch)) if (v) n.set(k, v); else n.delete(k); setParams(n, { replace: true }); };
  const motion = get('motion') === '1';
  const [kind, look, tag, words] = [get('kind'), get('look'), get('tag'), get('q')];
  const q = [kind, look, words].filter(Boolean).join(' ');
  const res = useDiscoverList(q, curator, motion, tag);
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
  const [open, setOpen] = useState<string | null>(null);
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
    <div className="studio discover">
      <header className="ask">
        <h1 className="ask-line">Discover: real sites by other people, to study on their own pages.</h1>
        <Chooser open={open} onOpen={setOpen} tally={res.data ? <><b>{total.toLocaleString('en')}</b> {total === 1 ? 'site' : 'sites'}</> : undefined} blanks={[
          { id: 'kind', before: 'Show me', after: ',', text: KINDS.find(([id]) => id === kind)?.[1] ?? 'any site', filled: !!kind, title: 'What kind of site?', any: 'Any kind', onClear: () => set({ kind: '' }),
            sets: [{ value: kind, options: KINDS.map(([id, label]) => ({ id, label: cap(label) })), onPick: (id) => set({ kind: id }) }] },
          { id: 'look', before: '', after: ',', text: LOOKS.find(([id]) => id === look)?.[1] ?? 'any look', filled: !!look, title: 'What should they look like?', any: 'Any look', onClear: () => set({ look: '' }),
            sets: [{ value: look, options: LOOKS.map(([id, label]) => ({ id, label: cap(label) })), onPick: (id) => set({ look: id }) }] },
          { id: 'motion', before: '', text: motion ? 'really moving' : 'any motion', filled: motion, title: 'Should they move?', any: 'Either is fine', onClear: () => set({ motion: '' }),
            sets: [{ value: motion ? '1' : '', options: [{ id: '1', label: 'Really moving', hint: '3D, page transitions, smooth scrolling' }], onPick: (id) => set({ motion: id }) }] },
        ]} />
        <WordSearch value={words} onChange={(v) => set({ q: v })} label="Search Discover by name, site, maker or style" placeholder="Or search by name, maker or style" />
        {curator && (
          <p className="lcard-tools">
            <button type="button" className="secondary" onClick={checkAll} disabled={!!checking}>{checking ?? 'Check previews for new links'}</button>{' '}
            {drafts.length > 0 && <button type="button" className="secondary" onClick={approveShown} disabled={!!approving}>{approving ?? `Approve the ${drafts.length} waiting cards shown`}</button>}
          </p>
        )}
      </header>
      <ErrorBox error={res.error} />
      <div className="wall-bar" data-results>
        <p aria-live="polite">{res.data ? <span><b>{total.toLocaleString('en')}</b> {total === 1 ? 'site' : 'sites'}</span> : 'Looking…'}{(q || motion || tag) && <button type="button" className="link" onClick={() => setParams(new URLSearchParams(), { replace: true })}>Start over</button>}</p>
        <button type="button" className="link" aria-pressed={tag === 'showcase-reel'} onClick={() => set({ tag: tag ? '' : 'showcase-reel' })}>{tag ? 'All sites' : 'Only the showcase reel'}</button>
      </div>
      {res.loading && !res.data ? <div className="contact contact-3" role="status" aria-label="Loading">{Array.from({ length: 6 }, (_, i) => <div key={i} className="print"><span className="print-sheet print-empty" /></div>)}</div>
        : items.length ? (
          <ul className="contact contact-3">
            {items.map((c) => <li key={c.id}><LinkPrint c={c} onLive={setLive} admin={curator ? <LinkAdmin c={c} onChecked={res.reload} /> : undefined} /></li>)}
          </ul>
        ) : <p className="nothing">No site fits that yet. Try fewer words, or start over.</p>}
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
function useDiscoverList(q: string, curator: boolean, motion = false, tag = '') {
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
        const r = await api<{ items: LinkCard[]; total: number }>('/discover', { query: { query: q || undefined, include_unapproved: curator || undefined, motion: motion || undefined, tag: tag || undefined, limit, offset: off } });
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
  }, [q, curator, motion, tag]);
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

const cap = (t: string) => t[0]!.toUpperCase() + t.slice(1);
/** The style note in a few words: "Online shop, dark theme, serif type". The font names and the rest stay in the full line. */
function short(c: LinkCard): string {
  const line = c.style?.line;
  if (!line) return c.description.startsWith('A website featured on') ? '' : c.description;
  const bits = line.split(' · ').filter((b) => !/^(no style details|few style details|built with|mood|(short|medium|long) page|image-led)/i.test(b)).map((b) => b.replace(/ \(.*\)$/, ''));
  return bits.slice(0, 3).join(', ');
}

/** Another site on the wall. The picture opens the site itself; "Look inside" shows it live here when the site allows that. */
export function LinkPrint({ c, onLive, admin }: { c: LinkCard; onLive?: (c: LinkCard) => void; admin?: React.ReactNode }) {
  const href = safeUrl(c.url);
  const [imgOk, setImgOk] = useState(true);
  const img = c.preview?.image && /^https?:\/\//.test(c.preview.image) && imgOk ? c.preview.image : null;
  const note = short(c);
  const picture = (
    <span className="print-sheet print-share">
      {img
        ? <img src={img} alt="" loading="lazy" referrerPolicy="no-referrer" decoding="async" onError={() => setImgOk(false)} draggable={false} />
        : <span className="print-word">{c.name}</span>}
    </span>
  );
  return (
    <figure className="print print-link-out">
      {href ? <a className="print-link" href={href} target="_blank" rel="noreferrer noopener nofollow">{picture}<span className="print-name">{c.name}<Out /></span></a> : <span className="print-link">{picture}<span className="print-name">{c.name}</span></span>}
      <figcaption>
        <span>{c.author ? `${c.author}, ` : ''}{c.site}</span>
        {note && <span className="print-note" title={c.style?.line}>{note}</span>}
        <span className="print-more">
          {onLive && canShowLive(c) && <button type="button" className="link" onClick={() => onLive(c)} aria-label={`Look inside ${c.name}`}>Look inside</button>}
          {c.found_on && safeUrl(c.found_on.url) && <span>Found on <a href={c.found_on.url} target="_blank" rel="noreferrer noopener nofollow">{c.found_on.name}<Out /></a></span>}
        </span>
        {admin}
      </figcaption>
    </figure>
  );
}

function LinkAdmin({ c, onChecked }: { c: LinkCard; onChecked: () => void }) {
  const [busy, setBusy] = useState(false);
  const run = async (path: string) => { setBusy(true); try { await api(path, { method: 'POST', body: {} }); onChecked(); } finally { setBusy(false); } };
  const id = encodeURIComponent(c.id);
  return (
    <span className="lcard-admin">
      {c.status && <Status value={c.status} />}{' '}
      {c.preview?.checked_at ? (c.preview.note ?? (c.preview.image ? 'Share image found.' : 'No share image.')) + (c.preview.frameable ? ' Live view allowed.' : '') : 'Preview not checked yet.'}{' '}
      <button type="button" className="link" onClick={() => run(`/discover/${id}/preview`)} disabled={busy}>{busy ? 'Working…' : 'Check again'}</button>
      {c.status === 'pending_review' && <>{' · '}<button type="button" className="link" onClick={() => run(`/reviews/${id}/approve`)} disabled={busy}>Approve</button></>}
    </span>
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
