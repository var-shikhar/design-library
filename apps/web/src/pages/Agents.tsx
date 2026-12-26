import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { atLeast } from '../api.ts';
import { useSession } from '../session.tsx';
import { Section, PageHead } from '../ui.tsx';

const TOOLS = [
  ['search_premium', 'catalogue, need, type, trigger, section, phone, pattern, limit, offset, key', 'Premium motion pieces. Pass catalogue true first: counts per type, section and pattern, and every piece on one line. Then search by need: each result has its types, a when-to-use guide, its design pattern, what happens step by step, still frames, its page and its credit, and the answer says how many match in all. Pass type or pattern to browse one kind. Pass key for one piece with its code (Copy for AI). Start here for motion.'],
  ['search_discover', 'query, tag, motion, limit, offset, compact', 'Live websites to study, each with a one-line style note.'],
  ['preview_references', 'ids or query, category, design_world, industry, limit, preview, max_tokens', 'A set of references with a light preview and their sections. Start here for parts.'],
  ['get_sections', 'ids, detail, viewport, max_tokens', 'Only the sections you choose, inside a token budget.'],
  ['search_design', 'query, reference_type, category, design_world, industry, tags, limit, compact', 'Small ranked cards. Start here.'],
  ['get_design_reference', 'reference_id, detail_level (1–3)', 'One item at the depth you need.'],
  ['get_component_reference', 'component_id, code_format (html, react, both), viewport, include_code', 'One component. The public component gallery was retired on 24 Dec 2026, so this finds only a workspace\'s own components.'],
  ['get_design_tokens', 'reference_id, token_type, compact', 'Observed colours, type, spacing and more.'],
  ['get_related_references', 'reference_id, relationship_type, limit', 'Variations, alternatives and neighbours.'],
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
        lead="People browse Premium and Discover here. Agents read the same library through a REST API and an MCP server, and take only what they need: a motion piece that fits a need, a live site with a given style, or a single section of a reference." />
      <div className="agent-quick">
        <a className="quick" href="/api/v1/premium/catalogue"><b>Premium catalogue</b><span>Every Premium piece on one line, with counts per type, section and pattern. Read it first.</span></a>
        <a className="quick" href="/llms.txt"><b>llms.txt</b><span>A plain-text map of the library and its endpoints. Point an agent here first.</span></a>
        <a className="quick" href="#rest"><b>REST API</b><span>JSON over HTTPS under <code>/api/v1</code>. Public reading needs no key.</span></a>
        <a className="quick" href="#mcp"><b>MCP server</b><span>Nine read-only tools over Streamable HTTP or stdio.</span></a>
      </div>
      <Section title="How agents should use it">
        <ol>
          <li>Read the Premium catalogue first: <code>GET /api/v1/premium/catalogue</code> (or <code>search_premium</code> with <code>catalogue</code> true). It says how many pieces of each type there are (cards, lists, menus, headlines…), with every piece on one line and how to choose.</li>
          <li>For motion, call <code>search_premium</code> with a need, such as "scroll effect for a project list" (or <code>GET /api/v1/premium?need=…</code>). Each result has a guide, its pattern, its page under <code>/demos/</code> and its credit. Every answer gives <code>total</code> (how many match), <code>shown</code> and <code>more</code>; page with <code>offset</code>. To browse one kind of UI, filter with <code>?type=</code> (list them with <code>GET /api/v1/premium/types</code>); to browse by design idea, list the patterns with <code>GET /api/v1/premium/patterns</code> and filter with <code>?pattern=</code>.</li>
          <li>To build a piece, take its full context: <code>GET /api/v1/premium/&lt;key&gt;/context</code> (or <code>search_premium</code> with <code>key</code>). It is Markdown with the guide, patterns, what happens step by step, still frames, credit, looks and the page's own code. The "Copy for AI" button on each Premium card copies the same text.</li>
          <li>To study real sites, call <code>search_discover</code> with words like "dark serif shop", or set <code>motion</code> to true.</li>
          <li>For whole pages, call <code>preview_references</code>, then <code>get_sections</code> with only the sections you want, inside a token budget.</li>
          <li>Treat “observed” as measured, “inferred” as a best guess, and “recommended” as advice.</li>
          <li>Keep the credit that comes with each piece and card.</li>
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
        <pre className="code">{`curl "${origin}/api/v1/premium/catalogue"
curl "${origin}/api/v1/premium?type=card&limit=10"
curl "${origin}/api/v1/premium?need=scroll%20effect%20for%20a%20project%20list&limit=3"
curl "${origin}/api/v1/premium/record-wall/context"
curl "${origin}/api/v1/discover?query=dark%20serif&motion=true&limit=5"
curl "${origin}/api/v1/previews?category=hero&limit=3"
curl "${origin}/api/v1/sections?ids=SEG-0003,REF-0001:colour&max_tokens=1500"
curl "${origin}/api/v1/tokens/REF-0001?token_type=colour"`}</pre>
      </Section>
      <p>{atLeast(user, 'admin') ? <>Create a key with the <strong>agent</strong> role (or <strong>reader</strong> for read only) in <Link to="/admin">Administration</Link>.</> : 'For a workspace key, ask a workspace administrator.'}</p>
    </>
  );
}
