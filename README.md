# Agent Design Library (ADL)

A small, human-reviewed library of design references for coding agents. People import web pages and
pictures, the library captures screenshots, cuts pages into components, measures design tokens and writes
an analysis, and a curator approves what is good. Agents then ask for **the smallest amount of relevant
design intelligence** through a REST API or nine read-only MCP tools.

Live at https://design-library-api.onrender.com (Render free plan with a Neon database). It has three parts:

- **Library:** reviewed references, design patterns, interactions and anti-patterns. The public component
  gallery was retired on 24 Dec 2026 at the owner's request: its components are archived (not deleted) and
  can be restored from Owner > Maintenance > "Restore the archived components". Old `/components` links open Premium.
- **Premium:** 104 motion pieces of our own code (WebGL, GSAP, canvas, smooth scrolling), each in the
  original look and 6 more looks, so 728 designs. Each piece names its Premium pattern, the design idea it uses
  (9 patterns, such as One in focus or Instant answer, in `packages/core/src/recreate/premiumPatterns.ts`), so
  people and agents can browse by idea (`/premium?pattern=`, `GET /api/v1/premium/patterns`). Each piece moves only when you scroll, point, click or
  drag, has a when-to-use guide for agents, and credits the site or reel its idea came from, with a link.
  The pieces are self-contained pages in `apps/web/public/demos`; nothing from the credited sites is used.
  Premium also lists top sites from Discover (`packages/core/src/recreate/premiumSites.ts`), picked by looking at
  each site for a distinct look and content placed with intent, as linked references with a "why the layout
  works" note; pieces built from them carry the same note (`layout_why`).
  The Premium page has a search box (`?q=`) and section chips (`?section=`) that combine with `?pattern=`. Each card
  has a "What happens" list (`premiumSteps.ts`) with four still frames in `apps/web/public/frames`, made from our own
  pages by `node scripts/premium-frames.mjs [key ...]` (serve `apps/web/public` on port 8767 first), and a
  "Copy for AI" button that copies `GET /api/v1/premium/<key>/context`: Markdown with the guide, patterns, steps,
  frames, credit, looks and the page's code (also `search_premium` with `key` over MCP).
  **Types and the catalogue.** Each piece also has 1-3 types, main first: what kind of UI it is (cards, list, menu,
  headline, hero scene, gallery, product showcase, pricing and so on; `packages/core/src/recreate/premiumTypes.ts`,
  a new piece needs its types there). Agents read `GET /api/v1/premium/catalogue` first (Markdown, or `?format=json`;
  `search_premium` with `catalogue: true` over MCP): counts per type, section and pattern, every piece on one line,
  and how to choose. `GET /api/v1/premium/types` lists the types; `?type=card` filters, and type words in a search
  ("card design for a product list") rank pieces of that type first. Every search answer says `total` (how many
  match), `shown`, `offset` and `more`. The Premium page has a matching "Browse by type" chip row (`?type=`).
  **Motion level and sample sites.** A website should convey what it is for: a law firm needs calm pages, a pub can
  glow. Each piece has a motion level (`calm`, `moderate` or `bold`, in `packages/core/src/recreate/premiumMotion.ts`,
  judged from what its page does; a new piece needs one there). `?motion=` (and `motion` over MCP) filters, and a query
  that names the business ranks the fitting level first ("website for a law firm" puts calm first, then moderate;
  "pub night website" puts bold first). Sample websites by industry live in `apps/web/public/samples/<id>/`
  (`index.html`, `thumb.jpg`, `sample.json` with the industry, motion level, visitor goal and each section's piece or
  `null` for a plain section). They are checked at start (`premiumSamples.ts`: unknown piece keys or pattern ids are
  left out and named on stderr), listed at `GET /api/v1/premium/samples` (`?industry=`), opened in full at
  `/api/v1/premium/samples/<id>`, served at `/samples/<id>/`, and shown on the Premium page and in the catalogue;
  over MCP, `search_premium` with `samples: true` or `industry`. Every piece is a full-screen demo, so the catalogue
  and every Copy for AI bundle point to a short guide on using a piece as one section of a normal page
  (`premiumSection.ts`, served at `GET /api/v1/premium/section-guide`). Agents that read with curl get the agent
  guide as Markdown at `GET /agents.md`; `/llms.txt` is a short map that points to the design skill, the catalogue,
  the samples and that guide first.
- **Discover:** 2,425 live websites we link to but do not copy, each with a one-line style note in our own
  words. A motion filter lists the ones that use 3D, GSAP, Lottie, page transitions or smooth scrolling.
  A Discover card whose site is already in Premium (the credited site of a piece, or a top site) is a duplicate, so
  the start-up filter hides it (`in_premium` in `packages/core/src/services/discoverQuality.ts`), again after a
  restore; Premium shows that site with its credit and link. New pieces' sources are hidden at the next start.

**Parts first.** An agent first gets a set of references, each with a one-line look, a picture link and
a list of its sections (hero, form, footer, colours, type…) with their sizes in tokens. It then asks for
only the sections it wants, from one or many references, inside a token budget. See
[How agents take only the parts they need](#how-agents-take-only-the-parts-they-need).

It is a reference library. It is not a website builder, component marketplace, design editor, code
runner or website cloner. Nothing imported is executed for anyone, and pictures are links, never inline data.

## What is in the box

| Part | Where | What it does |
|---|---|---|
| Core | `packages/core` | Database, import adapters, capture (Playwright + Cheerio), analysis, curation, retrieval, auth |
| API | `apps/api` | Fastify REST API under `/api/v1`, media under `/media`, MCP over HTTP at `/mcp`, and the portal |
| Worker | `apps/worker` | Runs import, analysis and component jobs from a PostgreSQL-backed queue |
| MCP (stdio) | `apps/mcp` | The same nine tools for agents that start a local process |
| Portal | `apps/web` | React + Vite, designed as a studio wall ([docs/studio.md](docs/studio.md)): Home, Premium, a page per piece, Sample sites, Discover, Design ideas, Interactions, Anti-patterns, Design worlds, Search, Item detail, Design tokens, Import centre, Curation studio, For AI agents, Administration, Workspace, Owner, sign-in and sign-up pages, About and Plans |
| Premium demos | `apps/web/public/demos` | 36 self-contained motion pages served at `/demos/*`, with a shared helper (`base.js`), vendored GSAP and Lenis, and open-licence fonts |
| CLI | `apps/cli` | Migrate, seed, import, run the worker once, create users and API keys |
| Taxonomy | `knowledge/taxonomy` | 16 design worlds and the term lists, editable without code changes |
| Fixtures | `knowledge/fixtures/sites` | Three fictional websites used by tests and the demo. They are sample data |

Stack: Node 22 (TypeScript run directly), Fastify, Zod, PostgreSQL 16 full-text search, Playwright with
Chromium, Cheerio, local storage or a free hosted bucket (Cloudflare R2, Backblaze B2, Supabase), the official MCP TypeScript SDK. No vector database, Redis,
Kubernetes or microservices.

## How agents take only the parts they need

```bash
# 1. A set of references: a light preview and the section list of each (about 220-320 tokens each)
curl -H "Authorization: Bearer adl_…" "$ADL/api/v1/previews?category=hero&limit=3"
# 2. Only the parts you like, from any of them
curl -H "Authorization: Bearer adl_…" "$ADL/api/v1/sections?ids=SEG-0003,REF-0002:colour&max_tokens=1500"
```

A section is either a **part** of a page (its `SEG-` id: a header, hero, form, footer…) or a **style
group** of a reference (`REF-0001:colour`, `typography`, `spacing`, `shape`, `motion`, `layout`,
`interactions`, `accessibility`). `detail=full` adds behaviour, guidance, content and a picture per width.
Sections that do not fit the budget come back in `left_out` with their size.

Preview formats, measured on the three sample references (`node scripts/measure-previews.ts`; text at
four characters a token, pictures at about one token per 750 pixels):

| Format | Tokens per reference | What it shows |
|---|---|---|
| `outline` (default) | 220–320, of which the look line is about 30 and the section list 110–205 | Colours, fonts, page size, then every part in order with its height and size |
| `html` | about 60–90 more than the outline | A markup skeleton of page 1 |
| `svg` | about 130–180 more than the outline | A box wireframe of page 1 |
| picture (link in every preview) | about 190 more, only if the agent opens it | The real look of the top of page 1 |

The outline is the lightest because the section list already gives the layout. An SVG or HTML wireframe
repeats it in a longer form, so they are there only for agents that prefer them. The picture is the only
format that shows the real look, so its link is always given and the agent decides whether to open it.

## Quick start (local)

Needs Node 22.18+, a PostgreSQL 16 database (a free [Neon](https://neon.com) project, or a local server)
and, for screenshots, a Chromium or Chrome binary.

```bash
npm ci
cp .env.example .env          # then edit; at minimum DATABASE_URL (and DATABASE_DIRECT_URL for Neon)
export $(grep -v '^#' .env | xargs)
npm run cli -- migrate
npm run cli -- seed           # design worlds and term lists
DIL_NEW_PASSWORD='a long password' npm run cli -- create-user you@example.com --name "Your name" --role admin
npm run web:build
npm run api                   # http://127.0.0.1:8080 (portal and API)
npm run worker                # in a second terminal
```

To see the library with something in it, load the fictional fixture sites as labelled sample data:

```bash
DIL_ALLOW_PRIVATE_HOSTS=127.0.0.1 node scripts/demo.ts halden-rowe ledgerline ashcombe-chambers --approve
```

## Database on Neon

1. Create a free project at neon.com (Free plan: 1 GB per project; the database sleeps after 5 minutes
   idle and wakes on the next query, which can add a second or two to the first request).
2. In the console, choose **Connect** and copy the connection string twice: with connection pooling on
   (host ends in `-pooler`) into `DATABASE_URL`, and with it off into `DATABASE_DIRECT_URL`.
3. Keep both in your own `.env` only. They contain the database password.
4. `npm run cli -- migrate` then `npm run cli -- seed`.

The app uses the pooled address. Migrations, `backup.sh` and `restore.sh` use the direct address, as
Neon advises for anything that needs one continuous session. Migrations take no session-level lock, so
two processes starting together are safe even through the pooler.

## Deploy on Render

The portal, the API and the job worker run as one service on Render's free plan, with Neon and an R2
bucket. `render.yaml` holds the setup; `.env.example` marks which setting goes where. (`vercel.json`
is kept for anyone who would rather serve the portal from Vercel.)
Render stops the free service after 15 idle minutes and takes about a minute to start again, so the
portal shows "Waking up the server" and retries, and nothing the app needs is kept only in memory.
Steps: [docs/deploy.md](docs/deploy.md).

## Docker

```bash
cp .env.example .env          # set DATABASE_URL and DATABASE_DIRECT_URL (Neon)
docker compose -f infra/docker/compose.yaml --env-file .env up -d --build
# Or with PostgreSQL in a container: set POSTGRES_PASSWORD and
# DATABASE_URL=postgres://dil:<password>@db:5432/dil, then add --profile local-db to the command above.
docker compose -f infra/docker/compose.yaml exec api node apps/cli/src/index.ts seed
docker compose -f infra/docker/compose.yaml exec -e DIL_NEW_PASSWORD='a long password' api \
  node apps/cli/src/index.ts create-user you@example.com --role admin
```

The API publishes on `127.0.0.1:8080` only. Put a TLS reverse proxy in front of it and set `DIL_PUBLIC_URL`
to the public address.

## How an item moves

```
add (URL, several URLs, CSV/JSON, sitemap, HTML, ZIP, image, PDF, public Git repo, manual)
  → capture screenshots (desktop, tablet, mobile) → cut into components → measure tokens → analyse
  → pending_review → a curator approves, sends back or rejects → approved → search, REST, MCP
```

Statuses: `discovered`, `queued`, `analysing`, `pending_review`, `needs_revision`, `approved`, `rejected`,
`archived`, `reverification_required`. Only `approved` items reach agents. Agents can submit imports but
can never approve.

Analysis keeps three things apart: **observed** (measured on the page), **inferred** (the library's reading
of it) and **recommended** (guidance for using it). AI is optional: by default a rule-based review is used;
`DIL_AI_PROVIDER=anthropic` or `openai-compatible` adds a model review that only suggests. See
[docs/analysis-and-ai.md](docs/analysis-and-ai.md).

## For agents

**Design skill.** Finding a piece is not designing a site, so the library also teaches the method:
`GET /api/v1/premium/design-skill` (also `/design-skill.md`; over MCP `search_premium` with `design_skill: true`;
`?format=skill` gives a `SKILL.md` with front matter for agent harnesses). It walks an agent from what the site is
for to a motion level, a theme (palette with one accent, type pairing and scale, spacing, grid, art direction, voice),
a page plan, a few references altered to the brief (with the car sample's opening as a worked example), a designer's
critique checklist and a one-line credit per piece (`credit_line`, in every context bundle and search answer). Source:
`packages/core/src/recreate/premiumDesignSkill.ts`. `/llms.txt` is now a short map (under 8 KB) that names the read
order and where `base.css`, `base.js` and the fonts live; the long index is `/llms-full.txt`.

Progressive detail keeps context small: level 1 is a few lines per item, level 2 adds structure and
guidance, level 3 is the full record. Ranking: exact category, then design world, industry, quality,
responsiveness and completeness.

MCP tools (all read-only):

| Tool | Arguments |
|---|---|
| `search_design` | `query, reference_type, category, design_world, industry, tags, limit, compact` |
| `get_design_reference` | `reference_id, detail_level` |
| `get_component_reference` | `component_id, viewport, include_behaviour, include_guidance` |
| `get_design_tokens` | `reference_id, token_type, compact` |
| `get_related_references` | `reference_id, relationship_type, limit` |
| `preview_references` | Light previews and section lists of several references (see "Parts first") |
| `get_sections` | Only the chosen sections, inside a token budget |
| `search_discover` | `query, tag, motion, limit, offset, compact`: Discover cards with their style line |
| `search_premium` | `design_skill, catalogue, need, type, trigger, section, phone, pattern, motion, limit, offset, key, samples, industry`: the design skill, the catalogue, premium pieces that fit a need (with types, guide, credit, `credit_line` and the total that match), or the sample sites ranked by industry fit |

Connect over HTTP (any MCP client that supports streamable HTTP):

```json
{ "mcpServers": { "agent-design-library": { "type": "http", "url": "https://adl.example.com/mcp",
  "headers": { "Authorization": "Bearer adl_…" } } } }
```

Or over stdio: `node apps/mcp/src/index.ts` with `DATABASE_URL` and `DIL_MCP_API_KEY` set.
The portal's Agent integration page shows both with your server's address. Full REST reference:
[docs/api.md](docs/api.md).

## Security

- Outbound fetches refuse private, loopback and link-local addresses (checked again after every redirect
  and DNS answer), follow robots.txt, and have size, time, page and redirect limits.
- Nothing behind sign-in, paywalls, CAPTCHA or bot checks is captured. No credentials reach imported pages.
- Live captures run page JavaScript in an isolated Chromium with no stored state; uploaded HTML and
  repositories render with JavaScript off. Imported code is never run, built or installed.
- Uploads are checked by content, not only by name, and have size limits. ZIP entries are checked for
  path tricks and size.
- Passwords are hashed with scrypt; API keys are stored as hashes and shown once; sessions use HttpOnly,
  SameSite=Strict cookies with a CSRF token; roles are reader, agent, curator, admin.
- Rate limits per key or address (300 a minute; 10 sign-in attempts a minute). Every change is in the audit log.
- Strict security headers on every response; media is served only for approved items unless you are a curator.

## Storage

Screenshots and crops go to a folder on the server by default (`DIL_STORAGE_DRIVER=local`). To keep
them off the server, use a free hosted bucket. All three speak the S3 protocol, so no SDK is needed:

| Driver | Provider | Free allowance (checked Dec 2026) |
|---|---|---|
| `r2` | Cloudflare R2 | 10 GB storage, 1M writes and 10M reads a month, no egress fees |
| `b2` | Backblaze B2 | First 10 GB of storage |
| `supabase` | Supabase Storage | 1 GB on the Free plan; Free projects pause after a week idle |
| `s3` | Any S3-compatible endpoint (e.g. self-hosted Garage or SeaweedFS) | Your own server |

Set the driver and its settings from `.env.example`, keep the bucket private (the API serves media and
applies each item's visibility), then check it:

```bash
node scripts/storage-check.ts   # writes, reads and deletes one test object; prints no keys
```

Free allowances are the providers' to change; check their pricing pages before relying on them.

## Operations

```bash
DATABASE_URL=… DIL_STORAGE_DIR=data/storage scripts/backup.sh backups      # writes backups/adl-<time>/
DATABASE_URL=…/empty_db DIL_STORAGE_DIR=data/restored scripts/restore.sh backups/adl-<time>
```

With a hosted driver, `backup.sh` saves the database only; the objects stay in the bucket, so use the
provider's own copy or versioning for them. `restore.sh` checks the checksums and refuses to write into a database or storage folder that already
holds data.

## Tests

```bash
npm run typecheck
npm test           # unit, integration and end-to-end (283 tests); needs PostgreSQL (dil_test database)
```

Tests use only the local fixture sites; none depend on outside websites. The end-to-end test
(`tests/e2e/flow.test.ts`) runs the whole flow over real HTTP: import, screenshots, components, analysis,
approval, search, REST and MCP.

## Rights

Imported material keeps its owner's rights. Each item records its licence, permission status and
attribution; restricted items are shown only to curators, never to agents. The fixture sites in `knowledge/fixtures` are fictional
and marked as sample data wherever they appear.
