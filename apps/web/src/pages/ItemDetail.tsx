import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, atLeast, mediaSrc } from '../api.ts';
import { useSession } from '../session.tsx';
import { formatHtml } from '../formatHtml.ts';
import { CardGrid, DEVICES, DevicePreview, ErrorBox, DetailSkeleton, Facts, Sample, Section, Status, useLoad, type Device } from '../ui.tsx';

const VIEWPORTS: Device[] = ['desktop', 'tablet', 'mobile'];

/** Reference detail: one component, reference or knowledge entry, with evidence kept apart from inference and advice. */
export function ItemDetail() {
  const { id = '' } = useParams();
  const { user } = useSession();
  const isComponent = id.startsWith('CMP-');
  const isReference = id.startsWith('REF-');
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
      {d.implementation?.html && <Code impl={d.implementation} provenance={d.provenance} />}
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

/** The reusable HTML of a recreated component, with what was changed from its source. Shown as text; nothing runs. */
function Code({ impl, provenance }: { impl: any; provenance: any }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(impl.html); setCopied(true); } catch { setCopied(false); } };
  const src: string | undefined = provenance?.source_url;
  const pretty = useMemo(() => formatHtml(impl.html), [impl.html]);
  return (
    <Section title="Code" note={`HTML with ${impl.styling ?? 'plain'} classes${impl.requires?.length ? `; needs ${impl.requires.map((r: any) => `${r.name}${r.version ? ` ${r.version}` : ''}`).join(', ')}` : ''}. Text and pictures are placeholders.`}>
      <p><button type="button" onClick={copy}>{copied ? 'Copied' : 'Copy the HTML'}</button> <span className="muted">{Math.round((impl.html.length / 1024) * 10) / 10} KB</span></p>
      <pre className="code"><code>{pretty}</code></pre>
      {impl.changes?.length ? <><h3>What we changed from the source</h3><Facts data={impl.changes} /></> : null}
      {src && /^https?:\/\//i.test(src) && <p className="muted wrap">Source file: <a href={src} target="_blank" rel="noreferrer noopener">{src}</a>{provenance?.licence ? ` (${provenance.licence})` : ''}</p>}
      {provenance?.attribution && <p className="muted">{provenance.attribution}</p>}
    </Section>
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
