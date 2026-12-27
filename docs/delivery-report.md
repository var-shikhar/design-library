# Delivery report: Agent Design Library

Date: 2026-12-23. Brief: the lighter "Agent Design Library" master prompt, then the owner's later asks
(a SaaS with sign-up and plans, Discover link-outs, and a Premium section of our own motion pieces).
State at the commit of 25 Dec 2026 (Premium patterns and Discover-to-Premium, batch 2).

**Checks at this commit:** `npm run typecheck` clean; `npm test` 232 of 232 passing (unit, integration and
one end-to-end test), all against local fixtures and a local PostgreSQL 16. Every premium piece was opened
in Chromium: all 36 react to their input, go still when left alone (the word-swap hero keeps swapping its
words, which is the piece itself) and show their credit line.

**Live at https://design-library-api.onrender.com** (Render free plan, Neon database). Checked by browser on
23 Dec 2026: health (database up), the Premium page (31 pieces, 217 designs, credit on every card), `GET /api/v1/discover` (2,425 cards), `GET /api/v1/premium?need=`
search, search totals for patterns (5), interactions (8) and anti-patterns (14), and that `/mcp` answers.
MCP tool calls were not made against the live server (the checking browser cannot send POST); they are
covered over HTTP by the integration and end-to-end tests.

## Implemented and tested

- **Imports:** one URL, several URLs, CSV/JSON lists, sitemaps (same host), file upload (HTML, ZIP, PNG,
  JPEG, WebP, PDF), public Git repositories (nothing built or run), manual references and components.
  Every import ends in `pending_review`; nothing is published without a person.
- **Capture:** Chromium through Playwright (page JavaScript on, isolated, no stored state) or a static
  HTML engine; desktop, tablet and mobile screenshots and crops; robots.txt; size, time, page and redirect
  limits; private and loopback addresses refused, including after redirects and DNS answers.
- **Components:** pages are cut into components with their own IDs, a parent category and a variation
  (for example hero → split, centred); thumbnails and per-viewport previews.
- **Analysis:** observed, inferred and recommended kept apart; design tokens (colour, type, spacing, radii,
  shadows, motion, breakpoints); accessibility checks; quality scores that only order the review queue.
- **AI:** rule-based by default. Anthropic and OpenAI-compatible adapters, which only suggest.
- **Curation:** review queue, approve, reject, send back, archive, restore, re-verify, history, segment
  corrections (rename, recategorise, split, merge, delete, restore), images, relations, audit log.
- **Statuses:** all nine from the brief.
- **Retrieval:** search with filters and ranking (exact category, world, industry, quality, responsive,
  completeness), detail levels 1 to 3, compact output, related items, links instead of binary data.
- **REST API:** every endpoint in the brief plus curation and admin routes (see `docs/api.md`).
- **Parts first (Dec 15):** `GET /previews` and `GET /sections` (MCP `preview_references` and
  `get_sections`). Each reference is split into parts and style groups with sizes; agents ask for only the
  parts they want inside a token budget. Preview formats were measured (see the README); the text outline
  is the default. Size limits are checked in `tests/integration/sections.test.ts`.
- **MCP:** nine read-only tools (the brief's five plus `preview_references`, `get_sections`,
  `search_discover` and `search_premium`), over stdio and over HTTP at `/mcp`, with the same access rules.
- **Discover (Dec 16-19):** 2,425 live websites as link-out cards (from One Page Love, Httpster, Lapa
  Ninja and showcase reels), each with a one-line style note in our own words and a motion filter. Nothing
  of the sites is copied. A premium filter hid cards with dead links or no share picture on 18 Dec; hidden
  cards are archived and can be restored.
- **Premium (Dec 20-26):** 104 motion pieces of our own code, each in the original look and 6 more, so 686
  designs. On 25 Dec every piece got a named Premium pattern (9 design ideas, browsable on the Premium page and
  through the API, MCP and llms.txt); the thinnest patterns led to batch 2: a pricing piece (price ladder) from
  Linear's pricing page, which also joined the top sites. On 24 Dec, 4 top sites from Discover (Cosmos, Bauhaus Clock, Heartbeat Drum Machine, Snøhetta)
  joined Premium as linked references with a "why the layout works" note, and 4 pieces were built from their
  ideas (search cloud, proof wall, pulse story, focus ladder). Each one moves only with its trigger (scroll, cursor, click or drag), shows a small hint, has a
  when-to-use guide (`use_for, sections, avoid_when, phone_cost`) for agents, and credits the site or reel
  its idea came from with a link, on its card and on its own page. Pieces are self-contained pages; their
  copy, pictures and code are ours. Tests check the guide, the credit, that no piece plays by itself, and
  that no credited site's address appears in a piece's code.
- **SaaS:** sign-up with email check, password reset, invites, workspaces, plans with a daily request
  allowance, usage metering and an owner panel (`tests/integration/saas.test.ts`).
- **Components to copy (retired 24 Dec 2026):** the owner asked to remove the Components tab and its
  components. Migration `006_archive_components.sql` archives the library's components once and keeps each
  one's earlier status in `component_archive`; Owner > Maintenance > "Restore the archived components" puts
  them back. Customers' workspaces keep theirs. The home page and the agent guide now lead to Premium and
  Discover, and old component links open Premium (curators can still open an archived component).
- **Security:** API keys (hashed, shown once), email and password sign-in (scrypt), roles, CSRF, rate
  limits, strict headers, media visibility rules, audit trail.
- **Taxonomy:** 16 design worlds and term lists, editable from the portal without code changes.
- **Knowledge:** 5 design patterns, 8 interaction references and 14 anti-patterns written for the library.
- **Portal:** every page of the brief plus Premium, Discover, Search, Workspace, Owner, sign-up and plans, served by the API.
- **Operations:** `.env.example`, backup and restore scripts (round trip tested into an empty database).
- **End-to-end:** `tests/e2e/flow.test.ts` covers add → screenshots → categories → analysis → approval →
  search → REST → MCP → related → compact over real HTTP.
- **Storage:** a local folder by default, or a free hosted bucket on Cloudflare R2, Backblaze B2 or
  Supabase (plus any S3-compatible endpoint), with settings checked at start and `scripts/storage-check.ts`.
- **Database:** works with a local PostgreSQL or a free Neon project (pooled address for the app, direct
  address for migrations and backups); migrations are safe to start from several processes at once.

## Partial

- Segmentation sometimes labels a whole inner page as one hero section. Curators can fix it with the
  segment editor, and re-analysis keeps their corrections.
- A reference's detail page lists only approved components; pending ones are in the review queue.
- The portal has no automated browser tests in `npm test`. `scripts/portal-shots.ts` takes screenshots of
  every page for a manual check. Narrow (phone) layouts were not checked by eye.
- Reference-level analysis has observed and inferred sections; the recommended section is on components.
- Git imports cover public repositories only.
- The live site uses the static capture engine and Render's local disk for files. Render wipes that disk on
  every restart and deploy, so live screenshots and uploads do not last. Switching `DIL_STORAGE_DRIVER` to
  `r2` (or `b2`, `supabase`) with the bucket's keys fixes this.
- Two premium pieces, Sticker peel and Guitar strings, credit "a creator site, to be confirmed": the owner
  pointed the ideas out on a site that has not been named yet, so they have no source link.
- The 10 components that were waiting for review on 23 Dec were archived with the rest on 24 Dec; 1
  reference still waits for a curator.
- Pieces with an opening animation (floral scramble, page flythrough, click momentum) take a few seconds
  to settle after the page loads, then stay still.

## Mocked or sample

- The three fixture websites are fictional and marked as sample data everywhere they appear.
- AI adapter tests use a stubbed network; no model was called.

## Not implemented

- The `api` import method (imports through a provider's official API), shown as planned in the portal.
- Private Git repositories with credentials.
- Live previews, sandboxes or any code runtime, and a vector database: out of scope by design.

## Needs credentials

- AI review with Anthropic or an OpenAI-compatible server: `DIL_AI_PROVIDER`, `DIL_AI_API_KEY`.
- A Neon project: `DATABASE_URL` and `DATABASE_DIRECT_URL`.
- Hosted storage: a free Cloudflare R2, Backblaze B2 or Supabase bucket and its keys (`DIL_STORAGE_DRIVER` and the settings in `.env.example`).

## Not externally verified

- Capture of real third-party websites (by design, tests use local fixtures only).
- The Docker image: the Dockerfile and compose file are written, but the build could not finish in the
  build environment because it blocks package downloads inside container builds.
- Storage against real Cloudflare R2, Backblaze B2 or Supabase buckets. The signing matches an independent
  reference (botocore) for all three endpoint shapes, and the full import-to-search flow passed against a
  local S3 server that checks signatures, but no real provider account was used.
- Live AI providers.
- MCP with agent clients other than the official MCP TypeScript SDK client.
