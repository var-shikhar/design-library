import { Link } from 'react-router-dom';
import { api } from '../api.ts';
import { ErrorBox, Loading, PageHead, useLoad } from '../ui.tsx';

const LIMIT_LABELS: Record<string, string> = {
  members: 'People in the workspace',
  api_keys: 'Agent API keys',
  imports_per_month: 'Imports a month',
  references: 'References kept',
  api_requests_per_day: 'Agent requests a day',
};
const fmt = (n: number | null) => (n === null ? 'No limit' : n.toLocaleString());

export function Welcome() {
  return (
    <div className="landing">
      <section className="hero">
        <p className="eyebrow">Agent Design Library</p>
        <h1>Design references your agents can <em>actually</em> use.</h1>
        <p className="lead">
          Reviewed components, patterns, interactions and tokens. Agents ask for a light preview first and then
          fetch only the parts they need, so they spend few tokens and copy nothing they shouldn't.
        </p>
        <div className="buttons">
          <Link className="button" to="/signup">Create a workspace</Link>
          <Link className="button secondary" to="/">Browse the library</Link>
          <Link className="button secondary" to="/pricing">Plans</Link>
        </div>
        <div className="flow" aria-label="How it works">
          <div><b>Import</b><span>A site, file or kit goes in.</span></div>
          <div><b>Review</b><span>A person checks every entry.</span></div>
          <div><b>Approve</b><span>Only approved entries reach agents.</span></div>
          <div><b>Retrieve</b><span>Agents pull just the parts they need.</span></div>
        </div>
      </section>
      <ul className="features">
        <li><span className="num">01</span><h3>Light first, detail on request</h3><p>Search returns short cards. An agent opens one section of one reference only when it needs it.</p></li>
        <li><span className="num">02</span><h3>Reviewed before it counts</h3><p>Imports land in review. Nothing reaches the approved library until a person approves it.</p></li>
        <li><span className="num">03</span><h3>Your references stay yours</h3><p>Each workspace sees its own imports and the shared library. Other workspaces never see yours.</p></li>
        <li><span className="num">04</span><h3>Built for agents</h3><p>Read-only MCP tools and a REST API, with API keys per workspace.</p></li>
      </ul>
    </div>
  );
}

export function Pricing() {
  const plans = useLoad(() => api('/plans'), []);
  if (plans.loading && !plans.data) return <Loading />;
  if (plans.error) return <ErrorBox error={plans.error} />;
  const list = plans.data.plans as { id: string; name: string; summary: string; limits: Record<string, number | null> }[];
  return (
    <>
      <PageHead eyebrow="Plans" title="Plans" lead={plans.data.billing.note} />
      <div className="two-col">
        {list.map((p) => (
          <section key={p.id} className="panel">
            <h2>{p.name}</h2>
            <p>{p.summary}</p>
            <dl className="facts">
              {Object.entries(p.limits).map(([k, v]) => (
                <div className="fact" key={k}><dt>{LIMIT_LABELS[k] ?? k}</dt><dd>{fmt(v)}</dd></div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <p><Link to="/signup">Create a workspace</Link> to start on Free.</p>
    </>
  );
}

export { LIMIT_LABELS, fmt };
