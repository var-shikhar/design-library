# REST API

Base path `/api/v1`. JSON in, JSON out. Errors look like
`{ "error": { "code": "not_found", "message": "…", "details": … } }` with a matching HTTP status
(400 bad input, 401 no or bad credentials, 403 role or CSRF, 404 not found or not visible, 413 too large,
429 rate limit).

## Who can call what

| How | Header |
|---|---|
| API key (agents, scripts) | `Authorization: Bearer adl_…` or `x-api-key: adl_…` |
| Portal session | `adl_session` cookie from `/auth/login`; changes also need `x-csrf-token` |
| Nobody | Allowed for reads of approved items only when `DIL_PUBLIC_READ=true` |

Roles: `reader` (read approved items), `agent` (read, submit imports), `curator` (review, edit, see
unreviewed items), `admin` (people, keys, worlds, taxonomy, audit). Agents can never approve.

## Reading (approved items, compact by default)

| Method and path | Notes |
|---|---|
| `GET /search` | `query, reference_type (component, reference, pattern, interaction, anti_pattern, token_set, world, any), category, design_world, industry, discipline, interaction, device, tags (comma list), min_quality, limit ≤ 50, offset, compact, max_tokens`. Returns `{ items, level, total, next_offset, approved_only }` |
| `GET /previews` | Parts first. A set of references, each with a light preview and its section list with sizes. `ids` (comma list of REF ids) or `query, category, design_world, industry, include_unapproved, limit ≤ 20`; `preview` (`outline` default, `html`, `svg`, `none`); `max_tokens`. A `category` puts references with that part first and names the parts in `matches`. Returns `{ how, items, left_out?, missing? }` |
| `GET /references/:id/overview` | The same for one reference |
| `GET /sections` | Only the chosen sections. `ids` (comma list, ≤ 30): `SEG-…` for a part, `REF-…:colour` (or `typography, spacing, shape, motion, layout, interactions, accessibility`) for a style group; `detail` (`brief` default, `full`); `viewport`; `max_tokens` (default 4000). Returns `{ sections, references, tokens, left_out?, missing? }` in the order asked |
| `GET /references`, `GET /references/:id?detail_level=1-3` | Page-level references. Level 2 leaves the full interaction list for level 3 and the `interactions` section |
| `GET /references/:id/related`, `GET /components/:id/related` | `relationship_type, limit` |
| `GET /components`, `GET /components/:id?detail_level=1-3` | Component references; `category, device` filters |
| `GET /components/:id/code?format=html\|react`, `GET /components/:id/react` | The component's code to copy, for components whose licence allows it |

The public component gallery was retired on 24 Dec 2026: the library's components are archived, so these
component routes now return only a workspace's own components (and archived ones to curators).
| `GET /worlds`, `GET /worlds/:id`, `GET /worlds/:id/profile` | The 16 design worlds |
| `GET /tokens`, `GET /tokens/:id` | Token sets observed on references; `token_type, compact` |
| `GET /patterns`, `GET /interactions`, `GET /anti-patterns`, `GET /knowledge/:id` | Knowledge entries |
| `GET /discover` | Discover: live websites we link to but may not copy. `query` (every word must match the name, description or style note), `tag`, `motion` (true: only sites whose style notes show 3D, GSAP, Lottie, page transitions or smooth scrolling), `limit ≤ 200`, `offset`. Each card has `style`: a one-line `line` in our own words (kind of site, theme, type, motion, mood marked as inferred) and its fields, read once from the page's own code; null until checked. Returns `{ items, total, offset, note }` |
| `GET /premium` | Premium: our own motion pieces. Each has `summary, built_with, interaction, url`, a `guide` (`trigger, use_for, sections, avoid_when, phone_cost, keywords`), a `credit` (the site and/or reel its idea came from, with links and a note in our own words) and its `looks` (`?v=1..6`). `?flat=1` lists every look as its own item. `?need=<words>` searches by need, with optional `trigger` (scroll, cursor, click, drag), `section`, `phone` (light, medium, heavy) and `limit`. Returns `{ items, total: { pieces, looks }, note }` |
| `GET /taxonomy?kind=…` | Term lists (industries, component categories, …) |
| `GET /plans` | The plans and their daily request allowance (public) |
| `GET /media/<key>` | Screenshots and crops (PNG, JPEG, WebP only) |

Detail levels: 1 = a few lines (id, name, summary, thumbnail link); 2 = adds structure, tokens summary and
guidance; 3 = the full record with observed, inferred and recommended analysis, visuals and provenance.
Pictures are always links.

## Importing (agent and above)

| Method and path | Body |
|---|---|
| `GET /imports/methods` | What each method does and its limits |
| `POST /imports/url` | `{ url, options }` |
| `POST /imports/bulk` | `{ urls? , csv?, json?, options }`, at most 200 |
| `POST /imports/sitemap` | `{ url, limit, options }`, same host only |
| `POST /imports/repository` | `{ url, ref, paths, options }`, public repositories, nothing is run |
| `POST /imports/files` | multipart `file` (HTML, ZIP, PNG, JPEG, WebP, PDF) and optional `options` JSON field |
| `GET /imports`, `GET /imports/:id` | Status, stages and the reference it produced |
| `POST /imports/:id/cancel`, `POST /imports/:id/retry` | |

`options`: `viewports, engine (auto, static, browser), maxPages, analyse, components, rights, title,
is_sample, allow_duplicate`. Imports return 202; the worker does the work.

## Curation (curator and above)

| Method and path | Notes |
|---|---|
| `GET /reviews` | Queue: `type, status (comma list), category, limit, offset` |
| `POST /reviews/:id/:action` | `approve, reject, revise, archive, restore, reverify`; `{ note }` (needed to reject or send back) |
| `GET /reviews/:id/history` | Every status change with who and why |
| `PATCH /references/:id`, `PATCH /components/:id` | Curated fields: title or name, summary, worlds, industries, disciplines, tags, category, variation; `restricted` is admin-only |
| `POST /references`, `POST /components` | Manual entries |
| `POST /references/:id/images`, `POST /components/:id/images` | Add screenshots or state images (multipart) |
| `GET/POST /references/:id/segments` | View and correct how a page was cut: rename, recategorise, split, merge, delete, restore |
| `POST /references/:id/reanalyse`, `POST /references/:id/rebuild-components` | Run analysis or the component cut again |
| `GET/POST /relations`, `DELETE /relations/:id` | Links between items |
| `PUT /knowledge` | Add or edit patterns, interactions and anti-patterns |

## Workspaces and plans (signed in)

`GET /workspaces`, `POST /workspaces`, `PATCH /workspace`, `GET /workspace/usage` (requests used today
against the plan's allowance). Sign-up, email check and password reset are under `/auth/` (`signup`,
`verify`, `verify/resend`, `reset/request`, `reset`, invites).

## Discover upkeep

`POST /discover` adds a link-out card and `POST /discover/:id/preview` reads its share picture and style
note again; both need a curator. `GET /discover/quality-dry-run` shows what the premium filter would keep
or hide, and changes nothing.

## Administration (admin)

`GET/POST/PATCH /admin/users`, `GET/POST/DELETE /admin/api-keys` (a new key is shown once),
`GET /admin/audit`, `GET /admin/ai`, `GET /admin/jobs`, `PUT/DELETE /worlds/:id`,
`POST /taxonomy`, `DELETE /taxonomy/:kind/:slug`.

## Sign-in

`POST /auth/login { email, password }` → `{ csrf_token, user, expires_in }` and the session cookie.
`GET /auth/me`, `POST /auth/logout`.

## MCP over HTTP

`POST /mcp` speaks the MCP streamable HTTP transport (stateless, JSON responses) with the same keys and
visibility rules. Tools: `search_design`, `get_design_reference`, `get_component_reference`,
`get_design_tokens`, `get_related_references`, `preview_references`, `get_sections`, `search_discover`
(Discover cards with their style line; `query, tag, motion, limit ≤ 50, offset, compact`) and
`search_premium` (premium pieces that fit a need, with guide and credit; `need, trigger, section, phone,
limit ≤ 100`). All nine are read-only. `GET /mcp` answers with a note to use POST.
