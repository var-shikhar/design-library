import { NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { useSession } from './session.tsx';
import { atLeast } from './api.ts';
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
import { SignIn } from './pages/SignIn.tsx';
import { WakeBanner } from './ui.tsx';

const LIBRARY = [
  ['/', 'Discover'], ['/components', 'Components'], ['/patterns', 'Design patterns'], ['/interactions', 'Interactions'],
  ['/worlds', 'Design worlds'], ['/tokens', 'Design systems & tokens'], ['/anti-patterns', 'Anti-patterns'],
] as const;

export function App() {
  const { user, signOut } = useSession();
  const nav = useNavigate();
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">Agent Design Library</div>
        <nav aria-label="Library">
          {LIBRARY.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
        </nav>
        <nav aria-label="Work">
          {atLeast(user, 'agent') && <NavLink to="/imports">Import centre</NavLink>}
          {atLeast(user, 'curator') && <NavLink to="/curation">Curation studio</NavLink>}
          <NavLink to="/agents">Agent integration</NavLink>
          {atLeast(user, 'admin') && <NavLink to="/admin">Administration</NavLink>}
        </nav>
        <div className="who">
          {user ? (
            <>
              <div>{user.name || user.email}</div>
              <div className="muted">{user.role}</div>
              <button className="link" onClick={async () => { await signOut(); nav('/'); }}>Sign out</button>
            </>
          ) : <NavLink to="/signin">Sign in</NavLink>}
        </div>
      </aside>
      <main className="content">
        <WakeBanner />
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
          <Route path="*" element={<p>This page does not exist.</p>} />
        </Routes>
      </main>
    </div>
  );
}
