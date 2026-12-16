import { Link } from 'react-router-dom';
import { atLeast } from '../api.ts';
import { useSession } from '../session.tsx';
import { Section, PageHead } from '../ui.tsx';

const TOOLS = [
  ['preview_references', 'ids or query, category, design_world, industry, limit, preview, max_tokens', 'A set of references with a light preview and their sections. Start here for parts.'],
  ['get_sections', 'ids, detail, viewport, max_tokens', 'Only the sections you choose, inside a token budget.'],
  ['search_design', 'query, reference_type, category, design_world, industry, tags, limit, compact', 'Small ranked cards. Start here.'],
  ['get_design_reference', 'reference_id, detail_level (1–3)', 'One item at the depth you need.'],
  ['get_component_reference', 'component_id, viewport, include_behaviour, include_guidance', 'A component to build from.'],
  ['get_design_tokens', 'reference_id, token_type, compact', 'Observed colours, type, spacing and more.'],
  ['get_related_references', 'reference_id, relationship_type, limit', 'Variations, alternatives and neighbours.'],
];

export function AgentIntegration() {
  const { user } = useSession();
  const origin = location.origin;
  const stdio = JSON.stringify({ mcpServers: { 'agent-design-library': { command: 'node', args: ['apps/mcp/src/index.ts'], cwd: '/path/to/adl', env: { DATABASE_URL: 'postgres://…', DIL_MCP_API_KEY: 'adl_…' } } } }, null, 2);
  const http = JSON.stringify({ mcpServers: { 'agent-design-library': { type: 'http', url: `${origin}/mcp`, headers: { Authorization: 'Bearer adl_…' } } } }, null, 2);
  return (
    <>
      <PageHead eyebrow="For agents" title="Agent integration" lead="Agents read the library through seven read-only MCP tools or the REST API. Both return only approved items, keep answers small, and give pictures as links." />
      <Section title="How agents should use it">
        <ol>
          <li>Call <code>preview_references</code> for a few references. Each comes with a one-line look, a picture link and its sections with their sizes in tokens.</li>
          <li>Call <code>get_sections</code> with only the sections you want, for example the hero of one reference and the colours of another.</li>
          <li>For single items, <code>search_design</code> returns level 1 cards.</li>
          <li>Open only the items you will use, at <code>detail_level</code> 2 for visuals and a summary, or 3 for measurements and guidance.</li>
          <li>Treat “observed” as measured, “inferred” as a best guess, and “recommended” as advice.</li>
        </ol>
      </Section>
      <Section title="MCP tools">
        <table><thead><tr><th>Tool</th><th>Arguments</th><th>Use</th></tr></thead>
          <tbody>{TOOLS.map(([n, a, u]) => <tr key={n}><td><code>{n}</code></td><td>{a}</td><td>{u}</td></tr>)}</tbody></table>
      </Section>
      <div className="two-col">
        <Section title="Connect over HTTP" note="Stateless Streamable HTTP. The key decides what the agent may see."><pre className="code">{http}</pre></Section>
        <Section title="Connect as a local process (stdio)" note="Runs next to the database. Logs go to stderr only."><pre className="code">{stdio}</pre></Section>
      </div>
      <Section title="REST examples">
        <pre className="code">{`curl -H "Authorization: Bearer adl_…" "${origin}/api/v1/previews?category=hero&limit=3"
curl -H "Authorization: Bearer adl_…" "${origin}/api/v1/sections?ids=SEG-0003,REF-0001:colour&max_tokens=1500"
curl -H "Authorization: Bearer adl_…" "${origin}/api/v1/search?query=editorial+hero&limit=5"
curl -H "Authorization: Bearer adl_…" "${origin}/api/v1/components/CMP-0001?viewport=mobile"
curl -H "Authorization: Bearer adl_…" "${origin}/api/v1/tokens/REF-0001?token_type=colour"`}</pre>
      </Section>
      <p>{atLeast(user, 'admin') ? <>Create a key with the <strong>agent</strong> role (or <strong>reader</strong> for read only) in <Link to="/admin">Administration</Link>.</> : 'Ask an administrator for an API key.'}</p>
    </>
  );
}
