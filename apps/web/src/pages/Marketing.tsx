import { Link } from 'react-router-dom';
import { api } from '../api.ts';
import { ErrorBox, Loading, useLoad } from '../ui.tsx';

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
      <h1>Design references your agents can use</h1>
      <p className="lead">
        The Agent Design Library keeps reviewed design references: components, patterns, interactions and
        tokens. Agents ask for a light preview first and then fetch only the parts they need, so they spend
        few tokens and copy nothing they shouldn't.
      </p>
      <div className="buttons">
        <Link className="button" to="/signup">Create a workspace</Link>
        <Link className="button secondary" to="/">Browse the library</Link>
        <Link className="button secondary" to="/pricing">Plans</Link>
      </div>
      <div className="two-col">
        <section className="panel"><h3>Light first, detail on request</h3><p>Search returns short cards. An agent opens one section of one reference only when it needs it.</p></section>
        <section className="panel"><h3>Reviewed before it counts</h3><p>Imports land in review. Nothing reaches the approved library until a person approves it.</p></section>
        <section className="panel"><h3>Your own references stay yours</h3><p>Each workspace sees its own imports and the shared library. Other workspaces never see yours.</p></section>
        <section className="panel"><h3>Built for agents</h3><p>Read-only MCP tools and a REST API, with API keys per workspace.</p></section>
      </div>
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
      <h1>Plans</h1>
      <p className="lead">{plans.data.billing.note}</p>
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
