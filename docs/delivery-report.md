# Delivery report: Agent Design Library

Date: 2026-12-15. Brief: the lighter "Agent Design Library" master prompt (code rebuilding and the composer
are out of scope). State at commit after Milestone 11.

**Checks at this commit:** `npm run typecheck` clean; `npm test` 132 of 132 passing (unit, integration and
one end-to-end test), all against local fixtures and a local PostgreSQL 16. The portal was opened in
Chromium page by page with sample data loaded.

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
- **MCP:** seven read-only tools (the brief's five plus `preview_references` and `get_sections`), over
  stdio and over HTTP at `/mcp`, with the same access rules.
- **Security:** API keys (hashed, shown once), email and password sign-in (scrypt), roles, CSRF, rate
  limits, strict headers, media visibility rules, audit trail.
- **Taxonomy:** 16 design worlds and term lists, editable from the portal without code changes.
- **Knowledge:** 5 design patterns, 8 interaction references and 14 anti-patterns written for the library.
- **Portal:** all 12 pages, served by the API.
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
- Publishing the code to a GitHub repository.

## Not externally verified

- Capture of real third-party websites (by design, tests use local fixtures only).
- The Docker image: the Dockerfile and compose file are written, but the build could not finish in the
  build environment because it blocks package downloads inside container builds.
- Storage against real Cloudflare R2, Backblaze B2 or Supabase buckets. The signing matches an independent
  reference (botocore) for all three endpoint shapes, and the full import-to-search flow passed against a
  local S3 server that checks signatures, but no real provider account was used.
- A real Neon database. The pooler-safe migrations were tested on a local PostgreSQL; the connection
  settings follow Neon's documentation but no Neon project was used.
- Live AI providers.
- MCP with agent clients other than the official MCP TypeScript SDK client.
