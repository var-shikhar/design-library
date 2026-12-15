import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '../session.tsx';
import { ErrorBox } from '../ui.tsx';

export function SignIn() {
  const { signIn, user } = useSession();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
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
    </form>
  );
}
