import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api, atLeast } from '../api.ts';
import { useSession } from '../session.tsx';
import { Section, PageHead, useLoad } from '../ui.tsx';

interface Sample { id: string; title: string; industry: string; motion_level: string; visitor_goal: string; pieces_used: string[]; url: string }

const TOOLS = [
  ['search_premium', 'design_skill, catalogue, need, type, motion, trigger, section, phone, pattern, limit, offset, key, samples, industry', 'Premium pieces. Pass design_skill true first for the design method, then catalogue true: counts per type, motion level, section and pattern, and every piece on one line. Then search by need: each result has its types, motion level, a when-to-use guide, its design pattern, what happens step by step, still frames, its page and its credit, and the answer says how many match in all. Pass type, pattern or motion (calm, moderate, bold) to browse one kind. Pass key for one piece with its code (Copy for AI). Pass samples true for the sample sites, or industry for the closest sample with its sections and pieces. Start here for motion.'],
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
  const samples = useLoad(() => api<{ items: Sample[]; total: number }>('/premium/samples'), []);
  const stdio = JSON.stringify({ mcpServers: { 'agent-design-library': { command: 'node', args: ['apps/mcp/src/index.ts'], cwd: '/path/to/adl', env: { DATABASE_URL: 'postgres://…', DIL_MCP_API_KEY: 'adl_…' } } } }, null, 2);
  const http = JSON.stringify({ mcpServers: { 'agent-design-library': { type: 'http', url: `${origin}/mcp`, headers: { Authorization: 'Bearer adl_…' } } } }, null, 2);
  return (
    <>
      <PageHead eyebrow="For AI agents" title="The library, for coding agents"
        lead="People browse Premium and Discover here. Agents read the same library through a REST API and an MCP server, and take only what they need: a motion piece that fits a need, a live site with a given style, or a single section of a reference." />
      <div className="agent-quick">
        <a className="quick" href="/api/v1/premium/design-skill"><b>Design skill</b><span>The method to design a site with the library, from purpose to critique. Read it first; as a SKILL.md with <code>?format=skill</code>.</span></a>
        <a className="quick" href="/api/v1/premium/catalogue"><b>Premium catalogue</b><span>Every Premium piece on one line, with counts per type, section and pattern. Read it second.</span></a>
        <a className="quick" href="/llms.txt"><b>llms.txt</b><span>A short plain-text map: what to read in which order, the endpoints and where the shared files live. The long index is <code>/llms-full.txt</code>.</span></a>
        <a className="quick" href="/agents.md"><b>agents.md</b><span>This guide as plain Markdown, for agents that read with curl or a fetch tool.</span></a>
        <a className="quick" href="#rest"><b>REST API</b><span>JSON over HTTPS under <code>/api/v1</code>. Public reading needs no key.</span></a>
        <a className="quick" href="#mcp"><b>MCP server</b><span>Nine read-only tools over Streamable HTTP or stdio.</span></a>
      </div>
      <Section title="Design thinking, not only parts">
        <p>Finding a piece is not designing a site. The design skill (<code>GET /api/v1/premium/design-skill</code>, or <code>search_premium</code> with <code>design_skill</code> true) is the method every connected agent should follow: read the brief for what the site is for, pick the motion level from the business, build a theme (one accent, a type pairing and scale, a spacing rhythm, a grid, one art direction, the voice), plan the page around the visitor's questions, choose few references and alter each one to the brief instead of copying its look, then critique the result with a designer's checklist and credit each piece in one line. Agent harnesses that install skills can take it as a <code>SKILL.md</code> with <code>?format=skill</code>.</p>
      </Section>
      <Section title="How agents should use it">
        <ol>
          <li>Plain-text agents can read this whole guide at <code>/agents.md</code>. Read the design skill first.</li>
          <li>Read the Premium catalogue first: <code>GET /api/v1/premium/catalogue</code> (or <code>search_premium</code> with <code>catalogue</code> true). It says how many pieces of each type there are (cards, lists, menus, headlines…), with every piece on one line and how to choose.</li>
          <li>For motion, call <code>search_premium</code> with a need, such as "scroll effect for a project list" (or <code>GET /api/v1/premium?need=…</code>). Each result has a guide, its pattern, its page under <code>/demos/</code> and its credit. Every answer gives <code>total</code> (only pieces that really fit; near misses come after them marked <code>weak</code> and are not counted), <code>shown</code> and <code>more</code>, and <code>suggest</code> (the nearest filters and sample) when few or none fit; page with <code>offset</code>. Filter by where a piece goes with <code>?section=</code> (canonical ids with counts: <code>GET /api/v1/premium/sections</code>). To browse one kind of UI, filter with <code>?type=</code> (list them with <code>GET /api/v1/premium/types</code>); to browse by design idea, list the patterns with <code>GET /api/v1/premium/patterns</code> and filter with <code>?pattern=</code>.</li>
          <li>Match the motion to the business: <b>calm</b> for law, finance, health, public services and B2B; <b>moderate</b> for restaurants, shops and studios; <b>bold</b> for nightlife, music, festivals and games. Filter with <code>?motion=</code>; a need that names the business ("website for a law firm", "pub night website") already ranks the fitting level first.</li>
          <li>If a sample site exists for the industry, open it first: <code>GET /api/v1/premium/samples?industry=…</code> (or <code>search_premium</code> with <code>industry</code>). It shows which pieces suit that business and which sections stay plain.</li>
          <li>To build a piece, take its full context: <code>GET /api/v1/premium/&lt;key&gt;/context</code> (or <code>search_premium</code> with <code>key</code>). It is Markdown with how to use it as a section of a normal page, the guide, motion level, patterns, what happens step by step, still frames, credit, looks and the page's own code. The "Copy for AI" button on each Premium card copies the same text. Each piece is a full-screen demo, so build it as one section and keep the other sections plain.</li>
          <li>To study real sites, call <code>search_discover</code> with words like "dark serif shop", or set <code>motion</code> to true.</li>
          <li>For whole pages, call <code>preview_references</code>, then <code>get_sections</code> with only the sections you want, inside a token budget.</li>
          <li>Treat “observed” as measured, “inferred” as a best guess, and “recommended” as advice.</li>
          <li>Keep the credit that comes with each piece and card.</li>
        </ol>
      </Section>
      {!!samples.data?.items.length && (
        <Section title="Sample sites by industry" note="Whole example websites built from Premium pieces. Details: GET /api/v1/premium/samples/<id>.">
          <div className="table-scroll"><table><thead><tr><th>Industry</th><th>Motion</th><th>Visitor goal</th><th>Pieces used</th><th>Page</th></tr></thead>
            <tbody>{samples.data.items.map((s) => <tr key={s.id}><td>{s.industry}</td><td>{s.motion_level}</td><td>{s.visitor_goal}</td><td>{s.pieces_used.map((k) => <code key={k}>{k} </code>)}</td><td><a href={s.url} target="_blank" rel="noopener">{s.title} ↗</a></td></tr>)}</tbody></table></div>
        </Section>
      )}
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
        <pre className="code">{`curl "${origin}/api/v1/premium/design-skill"
curl "${origin}/api/v1/premium/catalogue"
curl "${origin}/api/v1/premium?type=card&limit=10"
curl "${origin}/api/v1/premium?need=scroll%20effect%20for%20a%20project%20list&limit=3"
curl "${origin}/api/v1/premium?need=website%20for%20a%20law%20firm&motion=calm"
curl "${origin}/api/v1/premium/samples?industry=restaurant"
curl "${origin}/agents.md"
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
