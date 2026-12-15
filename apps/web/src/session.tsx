import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, setCsrf, type User } from './api.ts';

interface Session { user: User | null; ready: boolean; refresh(): Promise<void>; signIn(email: string, password: string): Promise<void>; signOut(): Promise<void>; switchWorkspace(id: string): Promise<void> }
const Ctx = createContext<Session>(null as unknown as Session);
export const useSession = () => useContext(Ctx);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const refresh = useCallback(async () => {
    try {
      const me = await api('/auth/me');
      setCsrf(me.csrf_token);
      setUser(me);
    } catch { setUser(null); setCsrf(''); }
    setReady(true);
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  const signIn = async (email: string, password: string) => {
    const r = await api('/auth/login', { body: { email, password } });
    setCsrf(r.csrf_token);
    setUser({ ...r.user, kind: 'user' });
    await refresh();
  };
  const switchWorkspace = async (id: string) => { await api('/auth/workspace', { body: { workspace_id: id } }); await refresh(); };
  const signOut = async () => { await api('/auth/logout', { method: 'POST' }).catch(() => {}); setCsrf(''); setUser(null); };
  return <Ctx.Provider value={{ user, ready, refresh, signIn, signOut, switchWorkspace }}>{children}</Ctx.Provider>;
}
