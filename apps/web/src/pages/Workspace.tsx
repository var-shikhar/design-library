import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, atLeast } from '../api.ts';
import { useSession } from '../session.tsx';
import { ErrorBox, Loading, Section, useLoad } from '../ui.tsx';
import { LIMIT_LABELS, fmt } from './Marketing.tsx';

/** The current workspace: its plan and usage, its name, its invites, and a way to start another one. */
export function WorkspacePage() {
  const { user, refresh, switchWorkspace } = useSession();
  const usage = useLoad(() => api('/workspace/usage'), [user?.workspace?.id]);
  if (!user) return <p><Link to="/signin">Sign in</Link> to see your workspace.</p>;
  return (
    <>
      <h1>{user.workspace?.name ?? 'Workspace'}</h1>
      {user.workspace?.suspended && <div className="error">This workspace is suspended. You can read it, but nothing can be changed.</div>}
      <Section title="Plan and usage" note="Billing is not switched on. The owner of the service sets each workspace's plan.">
        {usage.loading && !usage.data ? <Loading /> : usage.error ? <ErrorBox error={usage.error} /> : (
          <>
            <p>Plan: <strong>{usage.data.plan.name}</strong> · <Link to="/pricing">See plans</Link></p>
            <table><thead><tr><th>Limit</th><th>Used</th><th>Allowed</th></tr></thead>
              <tbody>{Object.entries(usage.data.usage as Record<string, { used: number; limit: number | null }>).map(([k, v]) => (
                <tr key={k}><td>{LIMIT_LABELS[k] ?? k}</td><td>{v.used.toLocaleString()}</td><td>{fmt(v.limit)}</td></tr>
              ))}</tbody></table>
          </>
        )}
      </Section>
      {atLeast(user, 'admin') && !user.workspace?.is_library && <Rename onDone={refresh} />}
      {atLeast(user, 'admin') && <Invites />}
      <NewWorkspace onDone={async (id) => { await switchWorkspace(id); }} />
    </>
  );
}

function Rename({ onDone }: { onDone: () => Promise<void> }) {
  const { user } = useSession();
  const [name, setName] = useState(user?.workspace?.name ?? '');
  const [error, setError] = useState<unknown>(null);
  const save = async (e: FormEvent) => {
    e.preventDefault(); setError(null);
    try { await api('/workspace', { method: 'PATCH', body: { name } }); await onDone(); } catch (err) { setError(err); }
  };
  return (
    <Section title="Name">
      <form className="row form" onSubmit={save}>
        <label>Workspace name<input value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={80} required /></label>
        <button>Save</button>
      </form>
      <ErrorBox error={error} />
    </Section>
  );
}

export function Invites() {
  const invites = useLoad(() => api('/admin/invites'), []);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('reader');
  const [link, setLink] = useState('');
  const [error, setError] = useState<unknown>(null);
  const send = async (e: FormEvent) => {
    e.preventDefault(); setError(null); setLink('');
    try { const r = await api('/admin/invites', { body: { email, role } }); setLink(r.link); setEmail(''); await invites.reload(); } catch (err) { setError(err); }
  };
  const revoke = async (id: string) => { setError(null); try { await api(`/admin/invites/${id}`, { method: 'DELETE' }); await invites.reload(); } catch (err) { setError(err); } };
  return (
    <Section title="Invites" note="We email the link. It works once, for 7 days, and only for the address you enter.">
      {link && <div className="ok">Invite sent. You can also pass on this link yourself: <code className="secret">{link}</code></div>}
      <form className="row form" onSubmit={send}>
        <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>Role<select value={role} onChange={(e) => setRole(e.target.value)}><option value="reader">reader</option><option value="curator">curator</option><option value="admin">admin</option></select></label>
        <button>Send invite</button>
      </form>
      <ErrorBox error={error} />
      {(invites.data?.items ?? []).length > 0 && (
        <table><thead><tr><th>Email</th><th>Role</th><th>State</th><th>Sent</th><th /></tr></thead>
          <tbody>{invites.data.items.map((i: any) => (
            <tr key={i.id}><td>{i.email}</td><td>{i.role}</td><td>{i.state}</td><td>{new Date(i.created_at).toLocaleDateString()}</td>
              <td>{i.state === 'open' && <button className="secondary small" onClick={() => revoke(i.id)}>Revoke</button>}</td></tr>
          ))}</tbody></table>
      )}
    </Section>
  );
}

function NewWorkspace({ onDone }: { onDone: (id: string) => Promise<void> }) {
  const [name, setName] = useState('');
  const [error, setError] = useState<unknown>(null);
  const create = async (e: FormEvent) => {
    e.preventDefault(); setError(null);
    try { const w = await api('/workspaces', { body: { name } }); setName(''); await onDone(w.id); } catch (err) { setError(err); }
  };
  return (
    <Section title="Start another workspace" note="You become its admin. It starts on the Free plan.">
      <form className="row form" onSubmit={create}>
        <label>Name<input value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={80} required /></label>
        <button>Create</button>
      </form>
      <ErrorBox error={error} />
    </Section>
  );
}
