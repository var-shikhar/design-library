# The site designer agent

`.claude/agents/site-designer.md` defines an agent that designs and builds a complete multi-page sample site for a made-up business in one field, using the design skill, the catalogue, the sample sites and the Premium pieces, then writes a critique and fixes what it finds.

## How to start it
- In Claude Code, from the repository: ask for it by name, for example "Use the site-designer agent to add a salon sample (warm, moderate motion)". Claude Code loads `.claude/agents/site-designer.md` as a subagent.
- Anywhere else: give an agent the contents of `.claude/agents/site-designer.md` as its instructions, plus a brief (the field, an optional variant direction, the worktree path and a free port).

Every run must deliver a complete site, not a demo: it runs the completeness checklist for its field (`GET /api/v1/premium/site-checklist?field=<id>`, design skill step 8), a link checker over every page and every form through to its confirmation.

Each run adds one folder under `apps/web/public/samples/<id>/` with several pages, `sample.json` (with `field`, `variant`, `choose_when` and `pages`), `CRITIQUE.md` and `thumb.jpg`. The server loads it at start; agents find it at `GET /api/v1/premium/samples` (`?field=<id>` lists the variants of one field) and in MCP (`search_premium` with `samples: true`).
