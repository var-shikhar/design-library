import { useState, type FormEvent } from 'react';
import { api } from '../api.ts';
import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '../session.tsx';
import { ErrorBox, useLoad } from '../ui.tsx';

export function SignIn() {
  const { signIn, user } = useSession();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const setup = useLoad(() => api('/auth/setup'), []);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { await signIn(email, password); nav('/'); } catch (err) { setError(err); }
    setBusy(false);
  };
  if (user) return <p>You are signed in as {user.email}.</p>;
  return (
    <form className="narrow form" onSubmit={submit}>
      <h1>Sign in</h1>
      <label>Email<input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
      <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
      <ErrorBox error={error} />
      <button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      <p className="muted"><Link to="/reset">Forgot your password?</Link> · <Link to="/signup">Create an account</Link></p>
      <p className="muted">Agents use API keys instead of signing in.</p>
      {setup.data?.needed && <p className="ok">This service has no accounts yet. <Link to="/setup">Set up the owner account</Link>.</p>}
    </form>
  );
}

/**
 * First-owner setup for a new deployment. It works only while there are no accounts and only with the
 * setup key from the host's settings (DIL_BOOTSTRAP_ADMIN_KEY), then closes for good.
 */
export function Setup() {
  const { signIn, user } = useSession();
  const nav = useNavigate();
  const status = useLoad(() => api('/auth/setup'), []);
  const [key, setKey] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError(null);
    try {
      await api('/auth/setup', { body: { key, name, email, password } });
      await signIn(email, password);
      nav('/owner');
    } catch (err) { setError(err); }
    setBusy(false);
  };
  if (user) return <p>You are signed in as {user.email}.</p>;
  if (status.error) return <ErrorBox error={status.error} />;
  if (!status.data) return null;
  if (!status.data.needed) return <p>Setup is done. <Link to="/signin">Sign in</Link>.</p>;
  if (!status.data.key_configured) return <p>Set DIL_BOOTSTRAP_ADMIN_KEY in the host's settings first, then come back to this page.</p>;
  return (
    <form className="narrow form" onSubmit={submit}>
      <h1>Set up the owner account</h1>
      <p className="muted">This works once, while the service has no accounts. Paste the value of DIL_BOOTSTRAP_ADMIN_KEY from your host's settings.</p>
      <label>Setup key<input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} required /></label>
      <label>Your name<input value={name} onChange={(e) => setName(e.target.value)} required /></label>
      <label>Email<input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
      <label>Password (at least 12 characters)<input type="password" autoComplete="new-password" minLength={12} value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
      <ErrorBox error={error} />
      <button disabled={busy}>{busy ? 'Setting up…' : 'Create the owner account'}</button>
    </form>
  );
}
