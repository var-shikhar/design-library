import { Link } from 'react-router-dom';
import { api } from '../api.ts';
import { ErrorBox, useLoad } from '../ui.tsx';

interface Piece {
  key: string; title: string; summary: string; interaction: string; url: string;
  credit?: { site?: { name: string; url: string }; reel?: { url: string; by?: string } };
}

/**
 * The front page: the two parts of the library people use. Premium (motion pieces of our own) and
 * Discover (live sites we link to). The component gallery was retired on 24 Dec 2026 at the owner's request.
 */
export function Home() {
  const premium = useLoad(() => api<{ items: Piece[]; total: { pieces: number; looks: number } }>('/premium'), []);
  const discover = useLoad(() => api<{ total: number }>('/discover', { query: { limit: 1 } }), []);
  const picks = (premium.data?.items ?? []).filter((p) => p.credit?.site).slice(0, 6);
  return (
    <div className="home">
      <section className="home-hero home-hero-compact">
        <h1>UI that does not look like everyone else's.</h1>
        <p className="lead">Motion pieces of our own to study and copy, and a gallery of live sites to learn from. People browse them here; AI agents read the same library through an API and an MCP server.</p>
        <div className="buttons">
          <Link className="button" to="/premium">Open Premium</Link>
          <Link className="button secondary" to="/discover">Open Discover</Link>
        </div>
        {premium.data && (
          <p className="hero-stats">
            <b>{premium.data.total.pieces}</b> motion pieces <span>·</span> <b>{premium.data.total.looks}</b> designs
            {discover.data ? <> <span>·</span> <b>{discover.data.total.toLocaleString('en')}</b> live sites in Discover</> : null}
          </p>
        )}
      </section>

      <ErrorBox error={premium.error} />
      {picks.length > 0 && (
        <section className="home-block" aria-labelledby="picks">
          <div className="block-head"><h2 id="picks">From Premium</h2><Link to="/premium">All pieces →</Link></div>
          <ul className="home-pm">
            {picks.map((p) => (
              <li key={p.key}>
                <h3>{p.title}</h3>
                <p className="muted small">{p.summary}</p>
                <p className="small"><span className="chip">{p.interaction}</span></p>
                <p className="small muted">Idea from <a href={p.credit!.site!.url} target="_blank" rel="noopener noreferrer">{p.credit!.site!.name} ↗</a></p>
                <p className="small"><a href={p.url}>Open full screen ↗</a></p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="how" aria-label="How it works">
        <div><b>1. Pick a piece</b><span>Each one moves only when you scroll, point, click or drag it, and comes in seven looks.</span></div>
        <div><b>2. Take the code</b><span>Every piece is one self-contained page. Copy it, or let your coding agent fetch it.</span></div>
        <div><b>3. Keep the credit</b><span>Each piece names the site or reel its idea came from, with a link to see the original.</span></div>
      </section>

      <aside className="agent-band" aria-labelledby="agents-band">
        <div>
          <p className="eyebrow">For AI agents</p>
          <h2 id="agents-band">Search by need, get only what you use.</h2>
          <p className="muted">Agents call <code>search_premium</code> with a need such as "scroll effect for a project list" and get the best pieces with a guide and credit. <code>search_discover</code> finds live sites by style.</p>
        </div>
        <div className="buttons">
          <Link className="button" to="/agents">For AI agents</Link>
        </div>
      </aside>
    </div>
  );
}
