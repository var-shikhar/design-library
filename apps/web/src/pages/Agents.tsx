import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { atLeast } from '../api.ts';
import { useSession } from '../session.tsx';
import { Section, PageHead } from '../ui.tsx';

const TOOLS = [
  ['preview_references', 'ids or query, category, design_world, industry, limit, preview, max_tokens', 'A set of references with a light preview and their sections. Start here for parts.'],
  ['get_sections', 'ids, detail, viewport, max_tokens', 'Only the sections you choose, inside a token budget.'],
  ['search_design', 'query, reference_type, category, design_world, industry, tags, limit, compact', 'Small ranked cards. Start here.'],
  ['get_design_reference', 'reference_id, detail_level (1–3)', 'One item at the depth you need.'],
  ['get_component_reference', 'component_id, code_format (html, react, both), viewport, include_code', 'A component to build from, with its code as HTML or React.'],
  ['get_design_tokens', 'reference_id, token_type, compact', 'Observed colours, type, spacing and more.'],
  ['get_related_references', 'reference_id, relationship_type, limit', 'Variations, alternatives and neighbours.'],
  ['search_discover', 'query, tag, motion, limit, offset, compact', 'Live websites to study, each with a one-line style note.'],
];

export function AgentIntegration() {
  const { user } = useSession();
  const { hash } = useLocation();
  // After the page scrolls to the top on arrival, go to the section the link named.
  useEffect(() => { if (!hash) return; const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" }), 80); return () => clearTimeout(t); }, [hash]);
  const origin = location.origin;
  const stdio = JSON.stringify({ mcpServers: { 'agent-design-library': { command: 'node', args: ['apps/mcp/src/index.ts'], cwd: '/path/to/adl', env: { DATABASE_URL: 'postgres://…', DIL_MCP_API_KEY: 'adl_…' } } } }, null, 2);
  const http = JSON.stringify({ mcpServers: { 'agent-design-library': { type: 'http', url: `${origin}/mcp`, headers: { Authorization: 'Bearer adl_…' } } } }, null, 2);
  return (
    <>
      <PageHead eyebrow="For AI agents" title="The library, for coding agents"
        lead="People browse components here. Agents read the same reviewed library through a REST API and an MCP server, and take only the parts they need: one component, its React code, its colours, or a single section of a reference." />
      <div className="agent-quick">
        <a className="quick" href="/llms.txt"><b>llms.txt</b><span>A plain-text map of the library and its endpoints. Point an agent here first.</span></a>
        <a className="quick" href="#rest"><b>REST API</b><span>JSON over HTTPS under <code>/api/v1</code>. Public reading needs no key.</span></a>
        <a className="quick" href="#mcp"><b>MCP server</b><span>Seven read-only tools over Streamable HTTP or stdio.</span></a>
      </div>
      <Section title="How agents should use it">
        <ol>
          <li>Find components with <code>search_design</code> (or <code>GET /api/v1/components?query=pricing&amp;has_code=true</code>). Results are small cards.</li>
          <li>Open one with <code>get_component_reference</code>. Ask for <code>code_format: "react"</code> to get a React component, <code>"html"</code> for HTML, or <code>"both"</code>.</li>
          <li>For whole pages, call <code>preview_references</code>, then <code>get_sections</code> with only the sections you want, inside a token budget.</li>
          <li>Treat “observed” as measured, “inferred” as a best guess, and “recommended” as advice.</li>
          <li>Keep the credit and licence line that comes with each component.</li>
        </ol>
      </Section>
      <Section title="MCP tools">
        <span id="mcp" className="anchor" />
        <div className="table-scroll"><table><thead><tr><th>Tool</th><th>Arguments</th><th>Use</th></tr></thead>
          <tbody>{TOOLS.map(([n, a, u]) => <tr key={n}><td><code>{n}</code></td><td>{a}</td><td>{u}</td></tr>)}</tbody></table></div>
      </Section>
      <div className="two-col">
        <Section title="Connect over HTTP" note="Stateless Streamable HTTP. The key decides what the agent may see."><pre className="code">{http}</pre></Section>
        <Section title="Connect as a local process (stdio)" note="Runs next to the database. Logs go to stderr only."><pre className="code">{stdio}</pre></Section>
      </div>
      <Section title="REST examples" note="Public reading works without a key. A workspace key adds that workspace's own items.">
        <span id="rest" className="anchor" />
        <pre className="code">{`curl "${origin}/api/v1/components?query=pricing&has_code=true&limit=5"
curl "${origin}/api/v1/components/CMP-0003/react"
curl "${origin}/api/v1/components/CMP-0003/code?format=html"
curl "${origin}/api/v1/components/CMP-0003?code_format=both"
curl "${origin}/api/v1/previews?category=hero&limit=3"
curl "${origin}/api/v1/sections?ids=SEG-0003,REF-0001:colour&max_tokens=1500"
curl "${origin}/api/v1/tokens/REF-0001?token_type=colour"`}</pre>
      </Section>
      <p>{atLeast(user, 'admin') ? <>Create a key with the <strong>agent</strong> role (or <strong>reader</strong> for read only) in <Link to="/admin">Administration</Link>.</> : 'For a workspace key, ask a workspace administrator.'}</p>
    </>
  );
}
