import { NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { useSession } from './session.tsx';
import { atLeast } from './api.ts';
import { SignUp, Verify, Reset, Invite, VerifyBanner } from './pages/Account.tsx';
import { Welcome, Pricing } from './pages/Marketing.tsx';
import { WorkspacePage } from './pages/Workspace.tsx';
import { OwnerPanel } from './pages/Owner.tsx';
import { Discover } from './pages/Discover.tsx';
import { Components } from './pages/Components.tsx';
import { KnowledgeList } from './pages/Knowledge.tsx';
import { Worlds, WorldDetail } from './pages/Worlds.tsx';
import { ItemDetail } from './pages/ItemDetail.tsx';
import { Tokens, TokenDetail } from './pages/Tokens.tsx';
import { ImportCentre, ImportDetail } from './pages/Imports.tsx';
import { Curation } from './pages/Curation.tsx';
import { AgentIntegration } from './pages/Agents.tsx';
import { Admin } from './pages/Admin.tsx';
import { SignIn, Setup } from './pages/SignIn.tsx';
import { WakeBanner } from './ui.tsx';

const LIBRARY = [
  ['/', 'Discover'], ['/components', 'Components'], ['/patterns', 'Design patterns'], ['/interactions', 'Interactions'],
  ['/worlds', 'Design worlds'], ['/tokens', 'Design systems & tokens'], ['/anti-patterns', 'Anti-patterns'],
] as const;

export function App() {
  const { user, signOut, switchWorkspace } = useSession();
  const spaces = user?.workspaces ?? [];
  const nav = useNavigate();
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">Agent Design Library</div>
        {user && spaces.length > 1 && (
          <label className="ws-switch">Workspace
            <select value={user.workspace?.id} onChange={async (e) => { await switchWorkspace(e.target.value); nav('/'); }}>
              {spaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </label>
        )}
        {user && spaces.length <= 1 && user.workspace && <div className="muted">{user.workspace.name}</div>}
        <nav aria-label="Library">
          {LIBRARY.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
        </nav>
        <nav aria-label="Work">
          {atLeast(user, 'agent') && <NavLink to="/imports">Import centre</NavLink>}
          {atLeast(user, 'curator') && <NavLink to="/curation">Curation studio</NavLink>}
          <NavLink to="/agents">Agent integration</NavLink>
          {user && <NavLink to="/workspace">Workspace and plan</NavLink>}
          {atLeast(user, 'admin') && <NavLink to="/admin">Administration</NavLink>}
          {user?.owner && <NavLink to="/owner">Owner panel</NavLink>}
        </nav>
        <nav aria-label="About">
          <NavLink to="/welcome">About</NavLink>
          <NavLink to="/pricing">Plans</NavLink>
        </nav>
        <div className="who">
          {user ? (
            <>
              <div>{user.name || user.email}</div>
              <div className="muted">{user.role}</div>
              <button className="link" onClick={async () => { await signOut(); nav('/'); }}>Sign out</button>
            </>
          ) : <><NavLink to="/signin">Sign in</NavLink> · <NavLink to="/signup">Create an account</NavLink></>}
        </div>
      </aside>
      <main className="content">
        <WakeBanner />
        <VerifyBanner />
        <Routes>
          <Route path="/" element={<Discover />} />
          <Route path="/components" element={<Components />} />
          <Route path="/patterns" element={<KnowledgeList type="pattern" title="Design patterns" intro="Reusable arrangements of components that solve a common layout or flow problem." />} />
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
          <Route path="*" element={<p>This page does not exist.</p>} />
        </Routes>
      </main>
    </div>
  );
}
