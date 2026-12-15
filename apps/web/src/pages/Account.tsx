import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, setCsrf } from '../api.ts';
import { useSession } from '../session.tsx';
import { ErrorBox, Loading, useLoad } from '../ui.tsx';

/** Sign-up, email checks, password resets and invites. Each form says the same thing whether or not
 *  an address already has an account, as the API does. */

export function SignUp() {
  const cfg = useLoad(() => api('/auth/config'), []);
  const [f, setF] = useState({ name: '', email: '', password: '', workspace_name: '' });
  const [done, setDone] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError(null); setBusy(true);
    try {
      const body = { ...f, workspace_name: f.workspace_name.trim() || undefined };
      setDone((await api('/auth/signup', { body })).message);
    } catch (err) { setError(err); }
    setBusy(false);
  };
  if (cfg.loading && !cfg.data) return <Loading />;
  if (cfg.data && cfg.data.signup !== 'open') {
    return (
      <div className="narrow">
        <h1>Create an account</h1>
        <p>Sign-up is by invitation for now. Ask a workspace admin for an invite link.</p>
        <p><Link to="/signin">Sign in</Link></p>
      </div>
    );
  }
  if (done) return <div className="narrow"><h1>Check your email</h1><p>{done}</p><p className="muted">The link works for 48 hours.</p></div>;
  return (
    <form className="narrow form" onSubmit={submit}>
      <h1>Create an account</h1>
      <label>Name<input autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label>Email<input type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></label>
      <label>Password<input type="password" autoComplete="new-password" minLength={12} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required /></label>
      <label>Workspace name<input placeholder="Your name's workspace" value={f.workspace_name} onChange={(e) => setF({ ...f, workspace_name: e.target.value })} /></label>
      <p className="note">Passwords need at least 12 characters. You start on the Free plan; nothing is charged.</p>
      <ErrorBox error={error} />
      <button disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      <p className="muted">Already have one? <Link to="/signin">Sign in</Link></p>
    </form>
  );
}

export function Verify() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const { refresh, user } = useSession();
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState<unknown>(null);
  const run = async () => {
    setState('busy'); setError(null);
    try { await api('/auth/verify', { body: { token } }); setState('done'); await refresh(); } catch (err) { setError(err); setState('idle'); }
  };
  if (!token) return <p>This page needs the link from your email.</p>;
  return (
    <div className="narrow">
      <h1>Check your email address</h1>
      {state === 'done' ? (
        <>
          <p className="ok">Your address is checked.</p>
          <p>{user ? <Link to="/">Go to the library</Link> : <Link to="/signin">Sign in</Link>}</p>
        </>
      ) : (
        <>
          <p>Press the button to finish. Links work once.</p>
          <button onClick={run} disabled={state === 'busy'}>{state === 'busy' ? 'Checking…' : 'Confirm my address'}</button>
          <ErrorBox error={error} />
        </>
      )}
    </div>
  );
}

export function Reset() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const ask = async (e: FormEvent) => {
    e.preventDefault(); setError(null); setBusy(true);
    try { setMsg((await api('/auth/reset/request', { body: { email } })).message); } catch (err) { setError(err); }
    setBusy(false);
  };
  const set = async (e: FormEvent) => {
    e.preventDefault(); setError(null); setBusy(true);
    try { await api('/auth/reset', { body: { token, password } }); setMsg('done'); } catch (err) { setError(err); }
    setBusy(false);
  };
  if (token) {
    if (msg === 'done') return <div className="narrow"><h1>Password changed</h1><p>Every earlier sign-in has ended. <Link to="/signin">Sign in</Link> with the new password.</p></div>;
    return (
      <form className="narrow form" onSubmit={set}>
        <h1>Choose a new password</h1>
        <label>New password<input type="password" autoComplete="new-password" minLength={12} value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        <ErrorBox error={error} />
        <button disabled={busy}>Save password</button>
      </form>
    );
  }
  if (msg) return <div className="narrow"><h1>Check your email</h1><p>{msg}</p></div>;
  return (
    <form className="narrow form" onSubmit={ask}>
      <h1>Reset your password</h1>
      <label>Email<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
      <ErrorBox error={error} />
      <button disabled={busy}>Send me a link</button>
    </form>
  );
}

export function Invite() {
  const { token = '' } = useParams();
  const { user, refresh } = useSession();
  const nav = useNavigate();
  const info = useLoad(() => api(`/auth/invites/${token}`), [token]);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const accept = async (e: FormEvent) => {
    e.preventDefault(); setError(null); setBusy(true);
    try {
      const r = await api(`/auth/invites/${token}/accept`, { body: info.data?.has_account ? {} : { name, password } });
      if (r.csrf_token) setCsrf(r.csrf_token);
      await refresh();
      nav('/workspace');
    } catch (err) { setError(err); }
    setBusy(false);
  };
  if (info.loading && !info.data) return <Loading />;
  if (info.error) return <div className="narrow"><h1>Invite</h1><ErrorBox error={info.error} /></div>;
  const inv = info.data;
  const signedInAsOther = user && user.email?.toLowerCase() !== inv.email.toLowerCase();
  return (
    <form className="narrow form" onSubmit={accept}>
      <h1>Join {inv.workspace}</h1>
      <p>You are invited as <strong>{inv.role}</strong>, for {inv.email}.</p>
      {inv.has_account ? (
        user && !signedInAsOther ? null : (
          <p className="muted">
            {signedInAsOther ? `You are signed in as ${user!.email}. ` : ''}
            Sign in as {inv.email} first, then open this link again. <Link to="/signin">Sign in</Link>
          </p>
        )
      ) : (
        <>
          <label>Name<input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label>Choose a password<input type="password" autoComplete="new-password" minLength={12} value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        </>
      )}
      <ErrorBox error={error} />
      {(!inv.has_account || (user && !signedInAsOther)) && <button disabled={busy}>Accept invite</button>}
    </form>
  );
}

/** Shown to a signed-in person whose address isn't checked yet. */
export function VerifyBanner() {
  const { user } = useSession();
  const [sent, setSent] = useState('');
  if (!user || user.kind !== 'user' || user.email_verified !== false) return null;
  const resend = async () => {
    try { await api('/auth/verify/resend', { method: 'POST' }); setSent('We sent a new link.'); } catch (e: any) { setSent(e.message); }
  };
  return (
    <div className="wake-banner" role="status">
      Check your email to finish signing up. Until then you can read, but not change anything.{' '}
      {sent ? <span>{sent}</span> : <button className="link" onClick={resend}>Send the link again</button>}
    </div>
  );
}
