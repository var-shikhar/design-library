import { useState } from 'react';
import { api } from '../api.ts';
import { useSession } from '../session.tsx';
import { ErrorBox, Facts, Loading, Section, useDebounced, useLoad } from '../ui.tsx';

/** The owner of the service: every workspace and account, plans, suspensions and the full audit log. */
export function OwnerPanel() {
  const { user } = useSession();
  if (!user?.owner) return <p>This page is for the owner of the service.</p>;
  return (
    <>
      <h1>Owner panel</h1>
      <Stats />
      <Maintenance />
      <Workspaces />
      <People />
      <OwnerAudit />
    </>
  );
}

function Stats() {
  const s = useLoad(() => api('/owner/stats'), []);
  if (s.loading && !s.data) return <Loading />;
  if (s.error) return <ErrorBox error={s.error} />;
  return (
    <div className="two-col">
      <Section title="Totals"><Facts data={s.data.counts} /></Section>
      <Section title="Settings" note="Sign-up is set by DIL_SIGNUP and mail by DIL_MAIL_DRIVER on the server.">
        <Facts data={{ signup: s.data.signup, mail: s.data.mail, plans: Object.fromEntries(s.data.plans.map((p: any) => [p.plan, p.n])) }} />
      </Section>
    </div>
  );
}

/**
 * A fixed list of maintenance actions. Each one asks for its name to be typed before it runs and is
 * written to the audit log. There is no way to run a script or a command from here, on purpose.
 */
function Maintenance() {
  const s = useLoad(() => api('/owner/ops'), []);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState<unknown>(null);
  const run = async (name: string, label: string) => {
    const typed = window.prompt(`${label}\n\nType "${name}" to confirm.`);
    if (typed === null) return;
    setBusy(name); setMsg(''); setError(null);
    try {
      const r: any = await api(`/owner/ops/${name}`, { body: { confirm: typed.trim() } });
      setMsg(r.message ?? 'Done');
      void s.reload();
    } catch (err) { setError(err); }
    setBusy('');
  };
  if (s.loading && !s.data) return <Loading />;
  if (s.error) return <ErrorBox error={s.error} />;
  const d = s.data;
  return (
    <Section title="Maintenance" note="Run these from any browser. Each asks you to type its name, and every run is in the audit log.">
      <Facts data={{
        migrations: d.migrations.pending.length ? `${d.migrations.pending.length} waiting: ${d.migrations.pending.join(', ')}` : `all ${d.migrations.applied.length} applied`,
        library: d.library, queue: d.queue, settings: d.settings,
      }} />
      <table>
        <tbody>{d.actions.map((a: any) => (
          <tr key={a.name}>
            <td><strong>{a.label}</strong><div className="muted">{a.detail}</div></td>
            <td><button className="secondary" disabled={!!busy || !!d.running} onClick={() => run(a.name, a.label)}>{busy === a.name ? 'Running…' : 'Run'}</button></td>
          </tr>
        ))}</tbody>
      </table>
      {msg && <p className="ok">{msg}</p>}
      <ErrorBox error={error} />
    </Section>
  );
}

function Workspaces() {
  const [q, setQ] = useState('');
  const dq = useDebounced(q);
  const list = useLoad(() => api('/owner/workspaces', { query: { q: dq || undefined } }), [dq]);
  const [error, setError] = useState<unknown>(null);
  const patch = async (id: string, body: unknown) => {
    setError(null);
    try { await api(`/owner/workspaces/${id}`, { method: 'PATCH', body }); await list.reload(); } catch (err) { setError(err); }
  };
  return (
    <Section title="Workspaces" note="Suspending a workspace makes it read-only for its members and its API keys.">
      <input placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search workspaces" />
      <ErrorBox error={error ?? list.error} />
      <table><thead><tr><th>Workspace</th><th>Plan</th><th>Members</th><th>References</th><th>Imports this month</th><th>Requests today</th><th /></tr></thead>
        <tbody>{(list.data?.items ?? []).map((w: any) => (
          <tr key={w.id} className={w.suspended ? 'inactive' : ''}>
            <td>{w.name} <span className="muted">{w.id}</span></td>
            <td>{w.is_library ? 'Library' : (
              <select value={w.plan} onChange={(e) => patch(w.id, { plan: e.target.value })} aria-label={`Plan for ${w.name}`}>
                <option value="free">Free</option><option value="team">Team</option>
              </select>
            )}</td>
            <td>{w.members}</td><td>{w.references}</td><td>{w.imports_this_month}</td><td>{w.requests_today}</td>
            <td>{!w.is_library && (
              <button className="secondary small" onClick={() => patch(w.id, { suspended: !w.suspended })}>{w.suspended ? 'Restore' : 'Suspend'}</button>
            )}</td>
          </tr>
        ))}</tbody></table>
    </Section>
  );
}

function People() {
  const [q, setQ] = useState('');
  const dq = useDebounced(q);
  const list = useLoad(() => api('/owner/users', { query: { q: dq || undefined } }), [dq]);
  const [error, setError] = useState<unknown>(null);
  const patch = async (id: string, body: unknown) => {
    setError(null);
    try { await api(`/owner/users/${id}`, { method: 'PATCH', body }); await list.reload(); } catch (err) { setError(err); }
  };
  return (
    <Section title="Accounts" note="Disabling an account signs it out everywhere. At least one owner always stays.">
      <input placeholder="Search by email or name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search accounts" />
      <ErrorBox error={error ?? list.error} />
      <table><thead><tr><th>Email</th><th>Workspaces</th><th>Checked</th><th>Last sign-in</th><th /></tr></thead>
        <tbody>{(list.data?.items ?? []).map((u: any) => (
          <tr key={u.id} className={u.disabled ? 'inactive' : ''}>
            <td>{u.email}{u.is_owner && <span className="badge">owner</span>}</td>
            <td>{(u.workspaces ?? []).map((w: any) => `${w.name} (${w.role})`).join(', ')}</td>
            <td>{u.email_verified ? 'yes' : 'no'}</td>
            <td>{u.last_login_at ? new Date(u.last_login_at).toLocaleString() : '—'}</td>
            <td><button className="secondary small" onClick={() => patch(u.id, { disabled: !u.disabled })}>{u.disabled ? 'Enable' : 'Disable'}</button></td>
          </tr>
        ))}</tbody></table>
    </Section>
  );
}

function OwnerAudit() {
  const [action, setAction] = useState('');
  const da = useDebounced(action);
  const log = useLoad(() => api('/owner/audit', { query: { action: da || undefined, limit: 100 } }), [da]);
  return (
    <Section title="Audit log, all workspaces">
      <input placeholder="Filter by action, e.g. invite." value={action} onChange={(e) => setAction(e.target.value)} aria-label="Action filter" />
      <ErrorBox error={log.error} />
      <table><thead><tr><th>When</th><th>Workspace</th><th>Who</th><th>Action</th><th>Target</th></tr></thead>
        <tbody>{(log.data?.items ?? []).map((a: any) => (
          <tr key={a.id}><td>{new Date(a.created_at).toLocaleString()}</td><td>{a.workspace_id ?? '—'}</td><td>{a.actor}</td><td>{a.action}</td><td>{a.target_type} {a.target_id}</td></tr>
        ))}</tbody></table>
    </Section>
  );
}
