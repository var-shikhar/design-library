import { useEffect, useLayoutEffect, useState } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { useSession } from './session.tsx';
import { atLeast } from './api.ts';
import { SignUp, Verify, Reset, Invite, VerifyBanner } from './pages/Account.tsx';
import { Welcome, Pricing } from './pages/Marketing.tsx';
import { WorkspacePage } from './pages/Workspace.tsx';
import { OwnerPanel } from './pages/Owner.tsx';
import { Discover } from './pages/Discover.tsx';
import { Home } from './pages/Home.tsx';
import { LinkOuts } from './pages/LinkOuts.tsx';
import { Premium } from './pages/Premium.tsx';
import { Piece } from './pages/Piece.tsx';
import { Compare } from './pages/Compare.tsx';
import { CompareTray } from './compare.tsx';
import { Samples } from './pages/Samples.tsx';
import { Ideas, KnowledgeList } from './pages/Knowledge.tsx';
import { Worlds, WorldDetail } from './pages/Worlds.tsx';
import { ItemDetail } from './pages/ItemDetail.tsx';
import { Tokens, TokenDetail } from './pages/Tokens.tsx';
import { ImportCentre, ImportDetail } from './pages/Imports.tsx';
import { Curation } from './pages/Curation.tsx';
import { AgentIntegration } from './pages/Agents.tsx';
import { Admin } from './pages/Admin.tsx';
import { SignIn, Setup } from './pages/SignIn.tsx';
import { BrandMark, SearchIcon, ThemeToggle, WakeBanner } from './ui.tsx';

/** The people's menu: just the library. Everything for agents and staff sits in the footer and the account menu. */
const MAIN = [['/premium', 'Premium'], ['/sample-sites', 'Sample sites'], ['/discover', 'Discover'], ['/patterns', 'Ideas']] as const;

/** Where each visited page was scrolled to, so going back to a wall lands where the visitor left it. */
const places = new Map<string, number>();
if (typeof history !== 'undefined') history.scrollRestoration = 'manual';

export function App() {
  const { user, signOut, switchWorkspace } = useSession();
  const spaces = user?.workspaces ?? [];
  const nav = useNavigate();
  const { pathname, key } = useLocation();
  const kind = useNavigationType();
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    setOpen(false);
    window.scrollTo({ top: kind === 'POP' ? places.get(key) ?? 0 : 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const note = () => { places.set(key, window.scrollY); };
    addEventListener('scroll', note, { passive: true });
    return () => removeEventListener('scroll', note);
  }, [key]);
  // How wide a classic scrollbar is, so what runs edge to edge lines up with the text beside it.
  useEffect(() => {
    const el = document.documentElement;
    const measure = () => { el.style.setProperty('--bar', `${innerWidth - el.clientWidth}px`); el.style.setProperty('--top', `${document.querySelector<HTMLElement>('.topbar-in')?.offsetHeight ?? 60}px`); };
    measure();
    addEventListener('resize', measure);
    return () => removeEventListener('resize', measure);
  }, []);
  const staff = atLeast(user, 'agent');
  return (
    <div className="site">
      <a className="skip" href="#main">Skip to content</a>
      <header className={open ? 'topbar open' : 'topbar'}>
        <div className="topbar-in">
          <Link to="/" className="brand"><BrandMark /><span>Design Library</span></Link>
          <button className="menu-toggle secondary" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen((o) => !o)}>{open ? 'Close' : 'Menu'}</button>
          <div className="topbar-menu" id="site-menu">
            <nav aria-label="Library" className="topnav">
              {MAIN.map(([to, label]) => <NavLink key={to} to={to}><span>{label}</span></NavLink>)}
              <NavLink to="/explore" className="nav-search"><SearchIcon /><span>Search</span></NavLink>
            </nav>
            <div className="topbar-side">
              <NavLink to="/agents" className="agent-link" title="How AI agents read this library over the API and MCP">For AI agents</NavLink>
              <ThemeToggle />
              {user ? (
                <details className="account">
                  <summary>{user.name || user.email}</summary>
                  <div className="account-menu">
                    <div className="who-role">{user.role}{user.workspace ? ` · ${user.workspace.name}` : ''}</div>
                    {spaces.length > 1 && (
                      <label className="ws-switch">Workspace
                        <select value={user.workspace?.id} onChange={async (e) => { await switchWorkspace(e.target.value); nav('/'); }}>
                          {spaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                        </select>
                      </label>
                    )}
                    {staff && <Link to="/imports">Import centre</Link>}
                    {atLeast(user, 'curator') && <Link to="/curation">Review queue</Link>}
                    <Link to="/workspace">Workspace and plan</Link>
                    {atLeast(user, 'admin') && <Link to="/admin">Administration</Link>}
                    {user.owner && <Link to="/owner">Owner panel</Link>}
                    <button className="link" onClick={async () => { await signOut(); nav('/'); }}>Sign out</button>
                  </div>
                </details>
              ) : <Link className="button secondary small-button" to="/signin">Sign in</Link>}
            </div>
          </div>
        </div>
      </header>
      <main className="content" id="main">
        <WakeBanner />
        <VerifyBanner />
        <div className="route" key={pathname}>
        <Routes>
          <Route path="/" element={<Home />} />
          {/* The component gallery was retired on 24 Dec 2026 at the owner's request; old links land on Premium. */}
          <Route path="/components" element={<Navigate to="/premium" replace />} />
          <Route path="/components/:category" element={<Navigate to="/premium" replace />} />
          <Route path="/explore" element={<Discover />} />
          <Route path="/discover" element={<LinkOuts />} />
          <Route path="/premium" element={<Premium />} />
          <Route path="/premium/:key" element={<Piece />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/sample-sites" element={<Samples />} />
          <Route path="/patterns" element={<Ideas />} />
          <Route path="/interactions" element={<KnowledgeList type="interaction" title="Interactions" intro="Interaction references described from visual evidence: what changes, when, and how fast. No code runs here." />} />
          <Route path="/anti-patterns" element={<KnowledgeList type="anti_pattern" title="Anti-patterns" intro="Things to avoid, with the reason and a better alternative." />} />
          <Route path="/worlds" element={<Worlds />} />
          <Route path="/worlds/:slug" element={<WorldDetail />} />
          <Route path="/item/:id" element={<ItemDetail />} />
          <Route path="/tokens" element={<Tokens />} />
          <Route path="/tokens/:id" element={<TokenDetail />} />
          <Route path="/imports" element={<ImportCentre />} />
          <Route path="/imports/:id" element={<ImportDetail />} />
          <Route path="/curation" element={<Curation />} />
          <Route path="/agents" element={<AgentIntegration />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/setup" element={<Setup />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/verify" element={<Verify />} />
          <Route path="/reset" element={<Reset />} />
          <Route path="/invite/:token" element={<Invite />} />
          <Route path="/welcome" element={<Welcome />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/workspace" element={<WorkspacePage />} />
          <Route path="/owner" element={<OwnerPanel />} />
          <Route path="*" element={<div className="nothing"><h1>Nothing is pinned at this address.</h1><p>The page may have moved. <Link to="/premium">Go to the wall</Link>, or <Link to="/explore">search the studio</Link>.</p></div>} />
        </Routes>
        </div>
      </main>
      <footer className="site-foot">
        <div className="foot-in">
          <div className="foot-brand">
            <Link to="/" className="brand"><BrandMark /><span>Design Library</span></Link>
            <p className="muted">A studio wall of web designs for people and AI agents. Every design names where its idea came from.</p>
          </div>
          <nav aria-label="Library links">
            <div className="nav-label">Library</div>
            <Link to="/premium">Premium</Link>
            <Link to="/sample-sites">Sample sites</Link>
            <Link to="/discover">Discover</Link>
            <Link to="/patterns">Design ideas</Link>
            <Link to="/explore">Search</Link>
            <Link to="/interactions">Interactions</Link>
            <Link to="/worlds">Design worlds</Link>
            <Link to="/tokens">Design tokens</Link>
            <Link to="/anti-patterns">Anti-patterns</Link>
          </nav>
          <nav aria-label="For AI agents">
            <div className="nav-label">For AI agents</div>
            <Link to="/agents">Agent guide</Link>
            <a href="/llms.txt">llms.txt</a>
            <Link to="/agents#rest">REST API</Link>
            <Link to="/agents#mcp">MCP server</Link>
          </nav>
          <nav aria-label="About">
            <div className="nav-label">About</div>
            <Link to="/welcome">About</Link>
            <Link to="/pricing">Plans</Link>
            {user ? <Link to="/workspace">Your workspace</Link> : <Link to="/signup">Create an account</Link>}
          </nav>
        </div>
      </footer>
      {/^\/($|premium|explore)/.test(pathname) && <CompareTray />}
      <nav className="dock" aria-label="Main">
        {([...MAIN.slice(0, 3), ['/explore', 'Search']] as const).map(([to, label]) => <NavLink key={to} to={to}><span>{label}</span></NavLink>)}
      </nav>
    </div>
  );
}
