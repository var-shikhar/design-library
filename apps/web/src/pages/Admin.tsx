import { useState, type FormEvent } from 'react';
import { api, atLeast, LIBRARY_ID, libraryTeam } from '../api.ts';
import { Invites } from './Workspace.tsx';
import { useSession } from '../session.tsx';
import { ErrorBox, Facts, Loading, Section, useLoad } from '../ui.tsx';

export function Admin() {
  const { user } = useSession();
  if (!atLeast(user, 'admin')) return <p>Administration is for administrators.</p>;
  return (
    <>
      <h1>Administration</h1>
      <p className="lead">For {user!.workspace?.name ?? 'this workspace'}.</p>
      <Users />
      <Invites />
      <Keys />
      {libraryTeam(user) && <WorldsEditor />}
      {libraryTeam(user) && <System />}
      <Audit />
    </>
  );
}

function Users() {
  const { user } = useSession();
  // Accounts made here count as checked, so only the owner and the library's admins add people directly.
  const direct = !!user?.owner || user?.workspace?.id === LIBRARY_ID;
  const users = useLoad(() => api('/admin/users'), []);
  const [f, setF] = useState({ email: '', name: '', role: 'curator', password: '' });
  const [error, setError] = useState<unknown>(null);
  const create = async (e: FormEvent) => {
    e.preventDefault(); setError(null);
    try { await api('/admin/users', { body: f }); setF({ email: '', name: '', role: 'curator', password: '' }); await users.reload(); } catch (err) { setError(err); }
  };
  const patch = async (id: string, body: unknown) => { setError(null); try { await api(`/admin/users/${id}`, { method: 'PATCH', body }); await users.reload(); } catch (err) { setError(err); } };
  const remove = async (id: string, email: string) => {
    if (!confirm(`Remove ${email} from this workspace? Their account stays.`)) return;
    setError(null); try { await api(`/admin/members/${id}`, { method: 'DELETE' }); await users.reload(); } catch (err) { setError(err); }
  };
  return (
    <Section title="People" note="Passwords need at least 12 characters. Changing a role or disabling an account signs that person out.">
      {users.loading && !users.data ? <Loading /> : (
        <table><thead><tr><th>Email</th><th>Name</th><th>Role</th><th>Last sign-in</th><th /></tr></thead>
          <tbody>{(users.data?.items ?? []).map((u: any) => (
            <tr key={u.id} className={u.disabled ? 'inactive' : ''}>
              <td>{u.email}</td><td>{u.name}</td>
              <td><select value={u.role} onChange={(e) => patch(u.id, { role: e.target.value })} aria-label={`Role for ${u.email}`}><option>reader</option><option>curator</option><option>admin</option></select></td>
              <td>{u.last_login_at ? new Date(u.last_login_at).toLocaleString() : '—'}</td>
              <td className="buttons">
                {direct && <button className="secondary small" onClick={() => patch(u.id, { disabled: !u.disabled })}>{u.disabled ? 'Enable' : 'Disable'}</button>}
                {u.id !== user?.id && <button className="secondary small" onClick={() => remove(u.id, u.email)}>Remove</button>}
              </td>
            </tr>
          ))}</tbody></table>
      )}
      {direct && <form className="row form" onSubmit={create}>
        <label>Email<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></label>
        <label>Name<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label>Role<select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option>reader</option><option>curator</option><option>admin</option></select></label>
        <label>Starting password<input type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required minLength={12} /></label>
        <button>Add person</button>
      </form>}
      <ErrorBox error={error} />
    </Section>
  );
}

function Keys() {
  const keys = useLoad(() => api('/admin/api-keys'), []);
  const [name, setName] = useState('');
  const [role, setRole] = useState('agent');
  const [shown, setShown] = useState('');
  const [error, setError] = useState<unknown>(null);
  const create = async (e: FormEvent) => {
    e.preventDefault(); setError(null);
    try { const r = await api('/admin/api-keys', { body: { name, role } }); setShown(r.key); setName(''); await keys.reload(); } catch (err) { setError(err); }
  };
  const revoke = async (id: string) => { if (!confirm('Revoke this key? Agents using it stop working at once.')) return; await api(`/admin/api-keys/${id}`, { method: 'DELETE' }).catch(setError); await keys.reload(); };
  return (
    <Section title="API keys" note="Only a hash is stored. A new key is shown once.">
      {shown && <div className="ok">New key, copy it now: <code className="secret">{shown}</code> <button className="small" onClick={() => setShown('')}>Hide</button></div>}
      <table><thead><tr><th>Name</th><th>Role</th><th>Prefix</th><th>Last used</th><th /></tr></thead>
        <tbody>{(keys.data?.items ?? []).map((k: any) => (
          <tr key={k.id} className={k.revoked ? 'inactive' : ''}><td>{k.name}</td><td>{k.role}</td><td><code>{k.prefix}</code></td><td>{k.last_used_at ? new Date(k.last_used_at).toLocaleString() : '—'}</td>
            <td>{k.revoked ? 'revoked' : <button className="secondary small" onClick={() => revoke(k.id)}>Revoke</button>}</td></tr>
        ))}</tbody></table>
      <form className="row form" onSubmit={create}>
        <label>Name<input value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. coding agent" /></label>
        <label>Role<select value={role} onChange={(e) => setRole(e.target.value)}><option value="reader">reader (read only)</option><option value="agent">agent (read and import)</option><option value="curator">curator</option><option value="admin">admin</option></select></label>
        <button>Create key</button>
      </form>
      <ErrorBox error={error} />
    </Section>
  );
}

function WorldsEditor() {
  const worlds = useLoad(() => api('/worlds'), []);
  const [edit, setEdit] = useState<any>(null);
  const [error, setError] = useState<unknown>(null);
  const open = async (slug: string) => setEdit(await api(`/worlds/${slug}/profile`));
  const save = async (e: FormEvent) => {
    e.preventDefault(); setError(null);
    const { slug, name, description, characteristics, typical_industries, applications, anti_patterns, related, sort } = edit;
    try { await api(`/worlds/${slug}`, { method: 'PUT', body: { name, description, characteristics, typical_industries, applications, anti_patterns, related, sort } }); setEdit(null); await worlds.reload(); } catch (err) { setError(err); }
  };
  return (
    <Section title="Design worlds" note="Edit names and descriptions here; no code change is needed.">
      <div className="chips-bar">{(worlds.data?.items ?? []).map((w: any) => <button key={w.slug} className="chip" onClick={() => open(w.slug)}>{w.name}</button>)}</div>
      {edit && (
        <form className="form" onSubmit={save}>
          <label>Name<input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
          <label>Description<textarea rows={3} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></label>
          <label>Applications (one per line)<textarea rows={3} value={(edit.applications ?? []).join('\n')} onChange={(e) => setEdit({ ...edit, applications: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })} /></label>
          <div className="buttons"><button>Save world</button><button type="button" className="secondary" onClick={() => setEdit(null)}>Cancel</button></div>
        </form>
      )}
      <ErrorBox error={error} />
    </Section>
  );
}

function System() {
  const ai = useLoad(() => api('/admin/ai'), []);
  const jobs = useLoad(() => api('/admin/jobs'), []);
  return (
    <div className="two-col">
      <Section title="AI analysis" note="Optional. Imports work without a model; a model only suggests labels for review. The key is never shown."><Facts data={ai.data} /></Section>
      <Section title="Work queue"><Facts data={jobs.data} /></Section>
    </div>
  );
}

function Audit() {
  const [action, setAction] = useState('');
  const log = useLoad(() => api('/admin/audit', { query: { action: action || undefined, limit: 100 } }), [action]);
  return (
    <Section title="Audit log">
      <input placeholder="Filter by action, e.g. reference.approve" value={action} onChange={(e) => setAction(e.target.value)} aria-label="Action filter" />
      <ErrorBox error={log.error} />
      <table><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Target</th></tr></thead>
        <tbody>{(log.data?.items ?? []).map((a: any) => <tr key={a.id}><td>{new Date(a.created_at).toLocaleString()}</td><td>{a.actor}</td><td>{a.action}</td><td>{a.target_type} {a.target_id}</td></tr>)}</tbody></table>
    </Section>
  );
}
