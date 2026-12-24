import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { api, atLeast, mediaSrc } from '../api.ts';
import { useSession } from '../session.tsx';
import { formatHtml } from '../formatHtml.ts';
import { CardGrid, DEVICES, DevicePreview, ErrorBox, DetailSkeleton, Facts, Sample, Section, Status, useLoad, type Device } from '../ui.tsx';
import { ComponentCard, useCategoryNames, useFavourites } from './Library.tsx';

const VIEWPORTS: Device[] = ['desktop', 'tablet', 'mobile'];

/** Reference detail: one component, reference or knowledge entry, with evidence kept apart from inference and advice. */
export function ItemDetail() {
  const { id = '' } = useParams();
  const { user, ready } = useSession();
  const isComponent = id.startsWith('CMP-');
  const isReference = id.startsWith('REF-');
  // The component gallery was retired on 24 Dec 2026; its components are archived. Curators can still open
  // one (to review or restore it); everyone else lands on Premium.
  if (isComponent && !ready) return <DetailSkeleton />;
  if (isComponent && !atLeast(user, 'curator')) return <Navigate to="/premium" replace />;
  if (isComponent) return <ComponentPage key={id} id={id} />;
  return <OtherItem key={id} id={id} isReference={isReference} user={user} />;
}

function OtherItem({ id, isReference, user }: { id: string; isReference: boolean; user: ReturnType<typeof useSession>['user'] }) {
  const isComponent = false;
  const item = useLoad(() => api(isComponent ? `/components/${id}` : `/references/${id}`, { query: { detail_level: 3 } }), [id]);
  const related = useLoad(() => (isComponent || isReference ? api(`/references/${id}/related`, { query: { limit: 12 } }) : Promise.resolve(null)), [id]);
  // On a phone, start with the phone size so the component is shown at its real size, not shrunk.
  const [vp, setVp] = useState<Device>(() => (typeof window !== 'undefined' && window.matchMedia?.('(max-width: 760px)').matches ? 'mobile' : 'desktop'));
  if (item.error) return <ErrorBox error={item.error} />;
  if (!item.data) return <DetailSkeleton />;
  const d = item.data;
  const previews: Record<string, string> = d.visuals?.previews ?? {};
  const pages: { url: string; title: string; screenshots: Record<string, string> }[] = d.visuals?.pages ?? [];
  return (
    <>
      <p className="back"><Link to="/">← Discover</Link></p>
      <header className="detail-head">
        <p className="eyebrow">{d.id} / {d.type?.replace(/_/g, ' ')}</p>
        <h1>{d.name}</h1>
        <div className="detail-meta">
          {d.category && <span>{d.category.replace(/-/g, ' ')}{d.variation ? ` · ${d.variation}` : ''}</span>}
          {d.world && <Link to={`/worlds/${d.world}`}>{d.world.replace(/-/g, ' ')}</Link>}
          <Status value={d.status} />
          {d.sample && <Sample />}
        </div>
        {d.description && <p className="lead">{d.description}</p>}
        {d.url && (/^https?:\/\//i.test(d.url)
          ? <p className="muted wrap">Source: <a href={d.url} target="_blank" rel="noreferrer noopener nofollow">{d.url} ↗</a></p>
          : <p className="muted">Source: {d.url}</p>)}
      </header>

      {Object.keys(previews).length > 0 && (
        <Section title="Visuals" note="Screenshots and crops of the reference. Pictures are links; nothing runs here.">
          <div className="tabs" role="tablist">
            {VIEWPORTS.filter((v) => previews[v]).map((v) => <button key={v} role="tab" aria-selected={vp === v} className={vp === v ? 'tab on' : 'tab'} onClick={() => setVp(v)}>{v}</button>)}
          </div>
          <img className="preview" src={mediaSrc(previews[vp] ?? Object.values(previews)[0])} alt={`${d.name} at ${vp} width`} />
          {d.visuals?.states?.length ? (
            <div className="states">{d.visuals.states.map((s: any) => <figure key={s.state}><img src={mediaSrc(s.url)} alt={`${d.name}, ${s.state} state`} /><figcaption>{s.state}</figcaption></figure>)}</div>
          ) : null}
        </Section>
      )}
      {pages.length > 0 && (
        <Section title="Pages" note="Full-page screenshots per screen width.">
          {pages.map((p) => (
            <div key={p.url} className="page-shots">
              <h3>{p.title || p.url}</h3>
              <div className="shots">{Object.entries(p.screenshots).map(([v, url]) => <figure key={v}><a href={mediaSrc(url)} target="_blank" rel="noreferrer"><img src={mediaSrc(url)} alt={`${p.title} at ${v} width`} loading="lazy" /></a><figcaption>{v}</figcaption></figure>)}</div>
            </div>
          ))}
        </Section>
      )}

      {Object.keys(previews).length === 0 && isComponent && d.implementation?.html && (
        <Section title="Live preview" note="Drawn from the stored code in a sealed frame: no scripts run and nothing loads from outside. Text and pictures are placeholders.">
          <div className="tabs" role="tablist" aria-label="Screen size">
            {VIEWPORTS.map((v) => <button key={v} role="tab" aria-selected={vp === v} className={vp === v ? 'tab on' : 'tab'} onClick={() => setVp(v)}>{DEVICES[v].label} <span className="muted">{DEVICES[v].width}</span></button>)}
          </div>
          {d.implementation.preview_styles === 'missing' && (
            <p className="notice">This component needs its kit's stylesheet, which is not stored yet, so it shows unstyled.
              {user?.owner ? ' Run Owner > Maintenance > Copy the HyperUI pilot to add it.' : ' The site owner can add it.'}</p>
          )}
          <DevicePreview key={`${d.id}-${vp}`} id={d.id} title={`${d.name} at ${DEVICES[vp].label.toLowerCase()} width`} device={vp} />
        </Section>
      )}
            {d.summary && <Section title="Summary"><p>{d.summary}</p></Section>}
      {d.guidance && <Section title="Guidance"><Facts data={d.guidance} /></Section>}

      <div className="evidence">
        {d.observed && <Section title="Observed" note="Measured from the captured page."><Facts data={d.observed} /></Section>}
        {(d.inferred || d.behaviour) && <Section title="Inferred" note="Worked out from the evidence; may be wrong."><Facts data={{ ...d.inferred, behaviour: d.behaviour }} /></Section>}
        {d.recommended && <Section title="Recommended" note="Advice for building something similar, not a measurement."><Facts data={d.recommended} /></Section>}
      </div>
      {d.limitations?.length ? <Section title="Limitations"><Facts data={d.limitations} /></Section> : null}
      {d.components?.length ? <Section title="Components from this reference"><CardGrid items={d.components.map((c: any) => ({ ...c, type: 'component' }))} /></Section> : null}
      {d.token_set_id && <p><Link to={`/tokens/${d.token_set_id}`}>Open the design tokens for this reference →</Link></p>}
      {related.data?.items?.length ? <Section title="Related"><CardGrid items={related.data.items.map((r: any) => ({ ...r, type: r.type ?? 'component', description: r.relation?.replace(/_/g, ' ') }))} /></Section> : null}
      <div className="two-col">
        {d.provenance && <Section title="Provenance and rights"><Facts data={d.provenance} /></Section>}
        {d.scores && <Section title="Estimated scores" note="Estimates to help review. Scores never approve anything."><Facts data={d.scores} /></Section>}
      </div>

      {atLeast(user, 'curator') && (isComponent || isReference) && <CuratorTools id={id} item={d} onChange={item.reload} />}
      {atLeast(user, 'curator') && (isComponent || isReference) && <ReviewHistory id={id} />}
    </>
  );
}

/**
 * One component, laid out for people: a big live preview at three screen sizes, the code to copy as
 * HTML or React, and the source and licence. The fuller record stays one click away.
 */
function ComponentPage({ id }: { id: string }) {
  const { user } = useSession();
  const label = useCategoryNames();
  const item = useLoad(() => api(`/components/${id}`, { query: { detail_level: 3 } }), [id]);
  const [vp, setVp] = useState<Device>(() => (typeof window !== 'undefined' && window.matchMedia?.('(max-width: 760px)').matches ? 'mobile' : 'desktop'));
  const [bg, setBg] = useState<string | null>(null);
  const fav = useFavourites();
  const more = useLoad(() => (item.data?.category ? api('/components', { query: { category: item.data.category, has_code: true, limit: 7 } }) : Promise.resolve(null)), [item.data?.category]);
  if (item.error) return <ErrorBox error={item.error} />;
  if (!item.data) return <DetailSkeleton />;
  const d = item.data;
  const impl = d.implementation;
  const prov = d.provenance ?? {};
  const others = ((more.data?.items ?? []) as any[]).filter((c) => c.id !== d.id).slice(0, 6);
  const look = impl?.preview ?? {};
  const shownBg = bg ?? look.background ?? (look.layout === 'center' ? '#f5f5f4' : '#ffffff');
  const saved = fav.has(d.id);
  return (
    <article className="cpage">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/components">Components</Link><span aria-hidden="true">/</span>
        {d.category ? <Link to={`/components/${d.category}`}>{label(d.category)}</Link> : <span>Other</span>}
      </nav>
      <header className="cpage-head">
        <div className="cpage-title">
          <h1>{d.name}</h1>
          <button type="button" className={saved ? 'save-btn on' : 'save-btn'} aria-pressed={saved} onClick={() => fav.toggle(d.id)}
            title="Saved in this browser only">{saved ? '♥ Saved' : '♡ Save'}</button>
        </div>
        {d.description && <p className="lead">{d.description}</p>}
        <div className="cpage-tags">
          {impl?.html ? <><span className="tag">HTML</span><span className="tag">React</span></> : <span className="tag">No code yet</span>}
          {impl?.styling === 'tailwind' && <span className="tag">Tailwind CSS</span>}
          {impl?.styling === 'css' && <span className="tag">Plain CSS</span>}
          {impl?.difficulty && <span className="tag" title="Estimated from the size of the code and whether it animates">{impl.difficulty[0].toUpperCase() + impl.difficulty.slice(1)} (estimate)</span>}
          {prov.licence && <span className="tag">{prov.licence} licence</span>}
          {d.status !== 'approved' && <Status value={d.status} />}
        </div>
      </header>

      {impl?.html ? (
        <section className="cpage-preview" aria-label="Preview">
          <div className="preview-bar">
            <div className="tabs" role="tablist" aria-label="Screen size">
              {VIEWPORTS.map((v) => <button key={v} role="tab" aria-selected={vp === v} className={vp === v ? 'tab on' : 'tab'} onClick={() => setVp(v)}>{DEVICES[v].label} <span className="muted">{DEVICES[v].width}</span></button>)}
            </div>
            <BackgroundPicker value={shownBg} onChange={setBg} />
          </div>
          {impl.preview_styles === 'missing' && <p className="notice">This component's stylesheet is not stored yet, so the preview shows it unstyled.</p>}
          <DevicePreview key={`${d.id}-${vp}`} id={d.id} title={`${d.name} at ${DEVICES[vp].label.toLowerCase()} width`} device={vp}
            bg={bg ?? undefined} small={look.layout === 'center'} />
        </section>
      ) : <p className="notice">This entry has no code to show yet. It is kept as a reference for its layout.</p>}

      {impl?.html && <CodePanel id={d.id} name={d.name} impl={impl} credit={prov.attribution} />}

      <section className="credit" aria-label="Source and licence">
        <p>
          {prov.attribution ?? 'Written for this library.'}
          {prov.source_url && /^https?:\/\//i.test(prov.source_url) && <> <a className="wrap" href={prov.source_url} target="_blank" rel="noreferrer noopener nofollow">View the source ↗</a></>}
        </p>
        {impl?.changes?.length ? (
          <details><summary>What we changed from the source</summary><Facts data={impl.changes} /></details>
        ) : null}
      </section>

      {others.length > 0 && (
        <section className="home-block" aria-labelledby="more">
          <div className="block-head"><h2 id="more">More {label(d.category).toLowerCase()}</h2><Link to={`/components/${d.category}`}>See all →</Link></div>
          <ul className="cgrid">{others.map((c, i) => <ComponentCard key={c.id} c={c} label={label} i={i} fav={fav} />)}</ul>
        </section>
      )}

      <details className="record">
        <summary>Full record <span className="muted">{d.id}: measurements, guidance and review details</span></summary>
        {d.summary && <Section title="Summary"><p>{d.summary}</p></Section>}
        {d.recommended && <Section title="Guidance" note="Advice for building with it, not a measurement."><Facts data={d.recommended} /></Section>}
        <div className="evidence">
          {d.observed && <Section title="Observed" note="Measured from the source."><Facts data={d.observed} /></Section>}
          {(d.inferred || d.behaviour) && <Section title="Inferred" note="Worked out from the evidence; may be wrong."><Facts data={{ ...d.inferred, behaviour: d.behaviour }} /></Section>}
        </div>
        {d.limitations?.length ? <Section title="Limitations"><Facts data={d.limitations} /></Section> : null}
        <div className="two-col">
          {d.provenance && <Section title="Provenance and rights"><Facts data={d.provenance} /></Section>}
          {d.scores && <Section title="Estimated scores" note="Estimates to help review. Scores never approve anything."><Facts data={d.scores} /></Section>}
        </div>
      </details>

      {atLeast(user, 'curator') && <CuratorTools id={id} item={d} onChange={item.reload} />}
      {atLeast(user, 'curator') && <ReviewHistory id={id} />}
    </article>
  );
}

const SWATCHES: Array<[string, string]> = [['#f5f5f4', 'Light'], ['#ffffff', 'White'], ['#212121', 'Dark'], ['#000000', 'Black']];

/** Changes only the preview's backdrop, so a light or dark component can be seen as intended. Nothing is saved. */
function BackgroundPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const v = value.toLowerCase();
  return (
    <div className="bg-picker" role="group" aria-label="Preview background">
      <span className="muted small">Background</span>
      {SWATCHES.map(([hex, name]) => (
        <button key={hex} type="button" className={v === hex ? 'swatch on' : 'swatch'} style={{ background: hex }} aria-pressed={v === hex}
          aria-label={`${name} background`} title={name} onClick={() => onChange(hex)} />
      ))}
      <label className="swatch swatch-custom" title="Pick any colour">
        <input type="color" value={/^#[0-9a-f]{6}$/.test(v) ? v : '#ffffff'} onChange={(e) => onChange(e.target.value)} aria-label="Custom background colour" />
      </label>
    </div>
  );
}

/** A prompt to paste into a coding agent: where to fetch this component and what to keep. */
function agentPrompt(id: string, name: string, credit?: string) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return [
    `Add the "${name}" component (${id}) from the Agent Design Library to this project.`,
    '',
    `Get the React version with: GET ${origin}/api/v1/components/${id}/code?format=react`,
    `(or plain HTML with format=html, or the MCP tool get_component_reference with id "${id}" and code_format "react").`,
    '',
    'Then:',
    '- Match the project\'s file layout and styling setup. Keep the component\'s look.',
    '- Replace the placeholder (lorem ipsum) text and images with real content.',
    credit ? `- Keep this credit in a comment next to the component: ${credit}` : '- Keep the credit from the response in a comment next to the component.',
    '- Do not run any script from the response; it is code to read and adapt.',
  ].join('\n');
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setState('done'); } catch { setState('failed'); }
    setTimeout(() => setState('idle'), 2000);
  };
  return <button type="button" className="copy" onClick={copy} aria-live="polite">{state === 'done' ? 'Copied' : state === 'failed' ? 'Select and copy' : label}</button>;
}

/** The code to copy: the stored HTML, or a React component made from it on the server. Shown as text; nothing runs. */
function CodePanel({ id, name, impl, credit }: { id: string; name: string; impl: any; credit?: string }) {
  type Tab = 'html' | 'react' | 'agent';
  const [tab, setTab] = useState<Tab>(() => { const t = localStorage.getItem('code-tab'); return t === 'react' || t === 'agent' ? t : 'html'; });
  const prompt = useMemo(() => agentPrompt(id, name, credit), [id, name, credit]);
  const react = useLoad(() => (tab === 'react' ? api(`/components/${id}/react`) : Promise.resolve(null)), [id, tab]);
  const pretty = useMemo(() => formatHtml(impl.html), [impl.html]);
  const pick = (t: Tab) => { setTab(t); localStorage.setItem('code-tab', t); };
  const r = react.data;
  return (
    <section className="code-panel" aria-label="Code">
      <div className="code-bar">
        <div className="tabs" role="tablist" aria-label="Code format">
          <button role="tab" aria-selected={tab === 'html'} className={tab === 'html' ? 'tab on' : 'tab'} onClick={() => pick('html')}>HTML</button>
          <button role="tab" aria-selected={tab === 'react'} className={tab === 'react' ? 'tab on' : 'tab'} onClick={() => pick('react')}>React</button>
          <button role="tab" aria-selected={tab === 'agent'} className={tab === 'agent' ? 'tab on' : 'tab'} onClick={() => pick('agent')}>For your agent</button>
        </div>
        {tab === 'html' ? <CopyButton text={impl.html} label="Copy HTML" /> : tab === 'agent' ? <CopyButton text={prompt} label="Copy prompt" /> : r?.jsx && <CopyButton text={r.jsx} label="Copy React" />}
      </div>
      {tab === 'agent' ? (
        <>
          <p className="muted small">Paste this into Claude Code, Cursor or another coding agent. It fetches the component from our API, so the code stays current.</p>
          <pre className="code code-wrap"><code>{prompt}</code></pre>
        </>
      ) : tab === 'html' ? (
        <>
          {impl.styling === 'tailwind' && <p className="muted small">Uses Tailwind CSS classes. Your project needs Tailwind set up for it to look as shown.</p>}
          <pre className="code"><code>{pretty}</code></pre>
        </>
      ) : react.error ? <ErrorBox error={react.error} /> : !r ? <div className="sk sk-block" role="status" aria-label="Loading" /> : (
        <>
          {r.notes?.length ? <ul className="code-notes">{r.notes.map((n: string) => <li key={n}>{n}</li>)}</ul> : null}
          <div className="file-name">{r.files?.jsx}</div>
          <pre className="code"><code>{r.jsx}</code></pre>
          {r.css && (
            <>
              <div className="code-bar"><div className="file-name">{r.files?.css}</div><CopyButton text={r.css} label="Copy CSS" /></div>
              <pre className="code"><code>{r.css}</code></pre>
            </>
          )}
        </>
      )}
    </section>
  );
}

function CuratorTools({ id, item, onChange }: { id: string; item: any; onChange: () => void }) {
  const isReference = id.startsWith('REF-');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [form, setForm] = useState({
    name: item.name ?? '', primary_world: item.world ?? '', industries: (item.industries ?? []).join(', '), tags: (item.tags ?? []).join(', '), category: item.category ?? '',
  });
  const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
  const run = async (label: string, f: () => Promise<unknown>) => {
    setError(null); setMsg('');
    try { await f(); setMsg(label); onChange(); } catch (e) { setError(e); }
  };
  const act = (action: string) => run(`Marked ${action}`, () => api(`/reviews/${id}/${action}`, { body: { note: note || undefined } }));
  const save = () => run('Saved', () => api(isReference ? `/references/${id}` : `/components/${id}`, {
    method: 'PATCH',
    body: isReference
      ? { title: form.name, primary_world: form.primary_world || null, industries: list(form.industries), tags: list(form.tags) }
      : { name: form.name, category: form.category, primary_world: form.primary_world || null, industries: list(form.industries), tags: list(form.tags) },
  }));
  return (
    <Section title="Curator tools" note="Changes are recorded in the audit log. Agents only ever see approved items.">
      <div className="two-col">
        <div className="form">
          <h3>Review</h3>
          <label>Note (needed to reject or send back)<textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} /></label>
          <div className="buttons">
            <button onClick={() => act('approve')}>Approve</button>
            <button className="secondary" onClick={() => act('revise')}>Send back</button>
            <button className="secondary" onClick={() => act('reject')}>Reject</button>
            <button className="secondary" onClick={() => act('archive')}>Archive</button>
            <button className="secondary" onClick={() => act('restore')}>Restore</button>
            {isReference && <button className="secondary" onClick={() => run('Analysis queued', () => api(`/references/${id}/reanalyse`, { body: {} }))}>Analyse again</button>}
          </div>
        </div>
        <div className="form">
          <h3>Metadata</h3>
          <label>{isReference ? 'Title' : 'Name'}<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          {!isReference && <label>Category<input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></label>}
          <label>Design world<input value={form.primary_world} onChange={(e) => setForm({ ...form, primary_world: e.target.value })} placeholder="e.g. editorial" /></label>
          <label>Industries (comma separated)<input value={form.industries} onChange={(e) => setForm({ ...form, industries: e.target.value })} /></label>
          <label>Tags (comma separated)<input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} /></label>
          <button onClick={save}>Save metadata</button>
        </div>
      </div>
      {isReference && <Segments id={id} onChange={onChange} />}
      {msg && <p className="ok">{msg}</p>}
      <ErrorBox error={error} />
    </Section>
  );
}

function Segments({ id, onChange }: { id: string; onChange: () => void }) {
  const segs = useLoad(() => api(`/references/${id}/segments`, { query: { all: 'true' } }), [id]);
  const [error, setError] = useState<unknown>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const edit = async (body: unknown) => {
    setError(null);
    try { await api(`/references/${id}/segments`, { body }); setPicked([]); await segs.reload(); onChange(); } catch (e) { setError(e); }
  };
  const items: any[] = segs.data?.items ?? [];
  return (
    <div className="segments">
      <h3>Detected sections</h3>
      <p className="note">Fix section boundaries here. Unreviewed components are rebuilt from the corrected sections; approved ones are never changed.</p>
      <table>
        <thead><tr><th /><th>Section</th><th>Category</th><th>Origin</th><th>Component</th><th /></tr></thead>
        <tbody>
          {items.map((s) => (
            <tr key={s.id} className={s.status !== 'active' ? 'inactive' : ''}>
              <td><input type="checkbox" aria-label={`Pick ${s.id}`} checked={picked.includes(s.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, s.id] : picked.filter((p) => p !== s.id))} disabled={s.status !== 'active'} /></td>
              <td>{s.label ?? s.id}</td>
              <td>{s.category}</td>
              <td>{s.origin}</td>
              <td>{s.component_id ? <Link to={`/item/${s.component_id}`}>{s.component_id}</Link> : '—'}</td>
              <td className="buttons">
                {s.status !== 'active'
                  ? <button className="secondary small" onClick={() => edit({ op: 'restore', segment_id: s.id })}>Restore</button>
                  : <>
                    <button className="secondary small" onClick={() => { const c = prompt('New category slug', s.category); if (c) void edit({ op: 'recategorize', segment_id: s.id, category: c }); }}>Category</button>
                    <button className="secondary small" onClick={() => edit({ op: 'split', segment_id: s.id })}>Split</button>
                    <button className="secondary small" onClick={() => edit({ op: 'delete', segment_id: s.id })}>Delete</button>
                  </>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className="secondary" disabled={picked.length < 2} onClick={() => edit({ op: 'merge', segment_ids: picked })}>Merge {picked.length || ''} picked sections</button>
      <ErrorBox error={error || segs.error} />
    </div>
  );
}

/** Notes from the sender and every review step, oldest first. */
function ReviewHistory({ id }: { id: string }) {
  const h = useLoad(() => api(`/reviews/${id}/history`), [id]);
  if (!h.data?.items?.length) return null;
  return (
    <Section title="Notes and review history">
      <ul className="history">{h.data.items.map((e: any, i: number) => (
        <li key={i}><span className="muted">{new Date(e.created_at).toLocaleString()} · {e.from_status ? `${e.from_status} → ` : ''}{e.to_status}</span>{e.note ? <p>{e.note}</p> : null}</li>
      ))}</ul>
    </Section>
  );
}
