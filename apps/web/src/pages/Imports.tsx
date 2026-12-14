import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, atLeast } from '../api.ts';
import { useSession } from '../session.tsx';
import { Empty, ErrorBox, Facts, Loading, Section, Status, useLoad } from '../ui.tsx';

const METHODS = [['url', 'One URL'], ['bulk', 'Several URLs or CSV/JSON'], ['sitemap', 'Sitemap'], ['files', 'File upload'], ['repository', 'Git repository'], ['manual', 'Manual entry']] as const;

export function ImportCentre() {
  const { user } = useSession();
  const [method, setMethod] = useState<(typeof METHODS)[number][0]>('url');
  const list = useLoad(() => api('/imports', { query: { limit: 50 } }), []);
  const running = (list.data?.items ?? []).some((i: any) => ['queued', 'running'].includes(i.status));
  useEffect(() => { if (!running) return; const t = setInterval(() => void list.reload(), 4000); return () => clearInterval(t); }, [running, list.reload]);
  if (!atLeast(user, 'agent')) return <p>Sign in with an account that can import to use the import centre.</p>;
  return (
    <>
      <h1>Import centre</h1>
      <p className="lead">Every import is checked by a person before it is published. Captures follow robots.txt, skip sign-ins and paywalls, and run imported pages in an isolated browser. Uploaded files never run scripts.</p>
      <div className="tabs" role="tablist">{METHODS.map(([m, l]) => <button key={m} role="tab" aria-selected={method === m} className={method === m ? 'tab on' : 'tab'} onClick={() => setMethod(m)}>{l}</button>)}</div>
      <section className="panel"><ImportForm method={method} onDone={list.reload} /></section>
      <h2>Recent imports</h2>
      <ErrorBox error={list.error} />
      {list.loading && !list.data ? <Loading /> : list.data?.items?.length ? (
        <table>
          <thead><tr><th>Started</th><th>Method</th><th>Input</th><th>Status</th><th>Stage</th><th>Reference</th></tr></thead>
          <tbody>{list.data.items.map((i: any) => (
            <tr key={i.id}>
              <td><Link to={`/imports/${i.id}`}>{new Date(i.created_at).toLocaleString()}</Link></td>
              <td>{i.method}</td>
              <td className="truncate">{i.input?.url ?? i.input?.filename ?? (i.children ? `${i.children} URLs` : '')}</td>
              <td><Status value={i.status} /></td>
              <td>{i.current_stage ?? ''}</td>
              <td>{i.reference_id ? <Link to={`/item/${i.reference_id}`}>{i.reference_id}</Link> : '—'}</td>
            </tr>
          ))}</tbody>
        </table>
      ) : <Empty>No imports yet.</Empty>}
    </>
  );
}

function ImportForm({ method, onDone }: { method: string; onDone: () => void }) {
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [maxPages, setMaxPages] = useState(3);
  const [engine, setEngine] = useState('auto');
  const [sample, setSample] = useState(false);
  const [rights, setRights] = useState('unknown');
  const [ref, setRef] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [msg, setMsg] = useState('');
  const options = { maxPages, engine, is_sample: sample, rights: { permission_status: rights } };
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError(null); setMsg('');
    try {
      let r: any;
      if (method === 'url') r = await api('/imports/url', { body: { url, options } });
      else if (method === 'sitemap') r = await api('/imports/sitemap', { body: { url, limit: 20, options } });
      else if (method === 'repository') r = await api('/imports/repository', { body: { url, ref: ref || undefined, options } });
      else if (method === 'bulk') {
        const t = text.trim();
        r = await api('/imports/bulk', { body: t.startsWith('[') || t.startsWith('{') ? { json: t, options } : /,/.test(t.split('\n')[0]) ? { csv: t, options } : { urls: t.split(/\s+/).filter(Boolean), options } });
      } else if (method === 'files') {
        if (!file) throw new Error('Pick a file first');
        const fd = new FormData();
        fd.set('options', JSON.stringify(options));
        fd.set('file', file);
        r = await api('/imports/files', { form: fd });
      } else {
        r = category
          ? await api('/components', { body: { name: title, category, is_sample: sample } })
          : await api('/references', { body: { title, url: url || undefined, is_sample: sample } });
        setMsg(`Created ${r.id}; it is waiting for review.`); onDone(); return;
      }
      setMsg(`Queued import ${r.id}.`); onDone();
    } catch (err) { setError(err); }
  };
  return (
    <form className="form" onSubmit={submit}>
      {['url', 'sitemap', 'repository'].includes(method) && <label>{method === 'repository' ? 'Repository URL (public, or one you are authorised to read)' : method === 'sitemap' ? 'Sitemap URL' : 'Page URL'}<input type="url" value={url} onChange={(e) => setUrl(e.target.value)} required /></label>}
      {method === 'repository' && <label>Branch or tag (optional)<input value={ref} onChange={(e) => setRef(e.target.value)} /></label>}
      {method === 'bulk' && <label>One URL per line, a CSV with a url column, or JSON<textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} required /></label>}
      {method === 'files' && <label>HTML, ZIP of a static site, PNG/JPEG/WebP screenshot or PDF (up to 25 MB)<input type="file" accept=".html,.htm,.zip,.png,.jpg,.jpeg,.webp,.pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} required /></label>}
      {method === 'manual' && <>
        <label>Title or name<input value={title} onChange={(e) => setTitle(e.target.value)} required /></label>
        <label>Component category (leave empty for a reference)<input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. hero" /></label>
        {!category && <label>Source URL (optional)<input type="url" value={url} onChange={(e) => setUrl(e.target.value)} /></label>}
      </>}
      {method !== 'manual' && <div className="row">
        <label>Pages per site<input type="number" min={1} max={50} value={maxPages} onChange={(e) => setMaxPages(Number(e.target.value))} /></label>
        <label>Capture<select value={engine} onChange={(e) => setEngine(e.target.value)}><option value="auto">Browser when available</option><option value="browser">Browser only</option><option value="static">HTML only (no screenshots)</option></select></label>
        <label>Permission<select value={rights} onChange={(e) => setRights(e.target.value)}><option value="unknown">Unknown</option><option value="granted">Granted</option><option value="public_licence">Public licence</option><option value="owned">We own it</option><option value="not_granted">Not granted</option></select></label>
      </div>}
      <label className="inline"><input type="checkbox" checked={sample} onChange={(e) => setSample(e.target.checked)} /> Mark as sample data</label>
      <button>{method === 'manual' ? 'Create for review' : 'Start import'}</button>
      {msg && <p className="ok">{msg}</p>}
      <ErrorBox error={error} />
    </form>
  );
}

export function ImportDetail() {
  const { id = '' } = useParams();
  const imp = useLoad(() => api(`/imports/${id}`), [id]);
  const active = imp.data && ['queued', 'running'].includes(imp.data.status);
  useEffect(() => { if (!active) return; const t = setInterval(() => void imp.reload(), 3000); return () => clearInterval(t); }, [active, imp.reload]);
  const act = async (a: string) => { await api(`/imports/${id}/${a}`, { body: {} }).catch(() => {}); void imp.reload(); };
  if (imp.error) return <ErrorBox error={imp.error} />;
  if (!imp.data) return <Loading />;
  const d = imp.data;
  return (
    <>
      <p><Link to="/imports">← Import centre</Link></p>
      <h1>Import <Status value={d.status} /></h1>
      <p className="muted">{d.method} · {d.input?.url ?? d.input?.filename ?? ''}</p>
      <div className="buttons">
        {active && <button className="secondary" onClick={() => act('cancel')}>Cancel</button>}
        {['failed', 'partial', 'cancelled'].includes(d.status) && <button className="secondary" onClick={() => act('retry')}>Retry</button>}
        {d.reference && <Link className="button" to={`/item/${d.reference.id}`}>Open {d.reference.id} for review</Link>}
      </div>
      {d.error && <ErrorBox error={d.error} />}
      <Section title="Stages">
        <ol className="stages">{d.stages.map((s: any) => <li key={s.stage}><Status value={s.status} /> {s.stage.replace(/_/g, ' ')}{s.error ? <span className="muted"> — {s.error.message}</span> : null}</li>)}</ol>
      </Section>
      {d.children?.length ? <Section title="URLs in this import"><Facts data={d.child_summary} /><ul>{d.children.map((c: any) => <li key={c.id}><Link to={`/imports/${c.id}`}>{c.url}</Link> <Status value={c.status} /></li>)}</ul></Section> : null}
    </>
  );
}
