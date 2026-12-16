import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, atLeast } from '../api.ts';
import { useSession } from '../session.tsx';
import { Empty, ErrorBox, Loading, Sample, Status, Thumb, useLoad } from '../ui.tsx';

const STATUSES = ['pending_review', 'needs_revision', 'reverification_required', 'discovered', 'approved', 'rejected', 'archived'];

export function Curation() {
  const { user } = useSession();
  const [type, setType] = useState('');
  const [status, setStatus] = useState('pending_review');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const q = useLoad(() => api('/reviews', { query: { type: type || undefined, status, limit: 60 } }), [type, status]);
  if (!atLeast(user, 'curator')) return <p>The curation studio is for curators.</p>;
  const act = async (id: string, action: string) => {
    setError(null);
    try { await api(`/reviews/${id}/${action}`, { body: { note: notes[id] || undefined } }); await q.reload(); } catch (e) { setError(e); }
  };
  return (
    <>
      <h1>Curation studio</h1>
      <p className="lead">Review what imports found. Nothing reaches agents until a curator approves it. {q.data?.note}</p>
      <div className="filters">
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Type"><option value="">References and components</option><option value="reference">References</option><option value="component">Components</option></select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">{STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select>
      </div>
      <ErrorBox error={error || q.error} />
      {q.loading && !q.data ? <Loading /> : q.data?.items?.length ? (
        <ul className="queue">
          {q.data.items.map((i: any) => (
            <li key={i.id} className="panel queue-item">
              <Thumb src={i.thumbnail_key ? `/media/${i.thumbnail_key}` : null} alt={i.name} previewId={i.type === 'component' ? i.id : undefined} />
              <div>
                <h3><Link to={`/item/${i.id}`}>{i.name}</Link></h3>
                <div className="card-meta"><span>{i.type}</span>{i.category && <span>{i.category}</span>}<Status value={i.status} />{i.is_sample && <Sample />}{i.quality != null && <span>est. quality {Math.round(i.quality)}</span>}<code>{i.id}</code></div>
                <input placeholder="Note (needed to reject or send back)" value={notes[i.id] ?? ''} onChange={(e) => setNotes({ ...notes, [i.id]: e.target.value })} aria-label={`Note for ${i.id}`} />
                <div className="buttons">
                  <button onClick={() => act(i.id, 'approve')}>Approve</button>
                  <button className="secondary" onClick={() => act(i.id, 'revise')}>Send back</button>
                  <button className="secondary" onClick={() => act(i.id, 'reject')}>Reject</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : <Empty>Nothing waiting in this state.</Empty>}
    </>
  );
}
