# Deploy on Render + Neon

The web portal, the API, the MCP endpoint and the job worker all run as **one service on Render**.
Data lives in **Neon** Postgres. Screenshots and uploads go in a hosted bucket (Cloudflare R2 is the
default here); until you add one, the `local` driver works but loses files on every restart.

```
browser / agent ──> Render (portal + API + MCP + worker) ──> Neon Postgres
                                                     └─> R2 bucket (optional at first)
```

Everything is on one address, so sign-in cookies are first-party and no CORS setup is needed.

## The Render form

| Field | Value |
|---|---|
| Runtime | Node |
| Build Command | `npm ci --include=dev && npm run web:build` |
| Start Command | `node apps/api/src/index.ts` |
| Health Check Path | `/healthz` |
| Instance type | Free |

`--include=dev` matters: the portal is built with Vite, a dev dependency, and npm skips dev
dependencies whenever `NODE_ENV=production` is set. Without it the build stops with "vite: not found"
and the service starts with the API only.

## Environment variables on Render

| Setting | Value | Notes |
|---|---|---|
| `DATABASE_URL`, `DATABASE_DIRECT_URL` | Neon pooled and direct strings | Secret. |
| `DIL_PUBLIC_URL` | The service's own address, e.g. `https://design-library-api.onrender.com` | Must be https. |
| `DIL_PUBLIC_READ` | `true` | Anyone can read approved items. |
| `DIL_INLINE_WORKER` | `true` | Render's free plan has no worker service. |
| `DIL_CAPTURE_ENGINE` | `static` | No Chromium on Render's Node runtime. |
| `DIL_STORAGE_DRIVER` | `local` now, `r2` once the keys are in | `local` files are lost on restart. |
| `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | From Cloudflare | Secret. Only with `r2`. |
| `DIL_BOOTSTRAP_ADMIN_KEY` | Optional | Only to create the first admin over the API. Remove afterwards. |
| `DIL_SIGNUP` | `invite` (default), `open` or `closed` | `open` lets anyone create a Free workspace. |
| `DIL_MAIL_DRIVER` | `console` now, `resend` later | `console` prints mail to Render's log; nobody receives it. |
| `DIL_MAIL_FROM`, `RESEND_API_KEY` | From Resend | Secret key. Only with `resend`. |

Secrets never go in `render.yaml` or any file in the repository.

## Steps

1. **Neon.** Create a project (pick Singapore, or the region nearest your Render region). Copy the
   pooled and the direct connection strings.
2. **Render.** New > Web Service (or New > Blueprint, which reads `render.yaml`). Fill in the form and
   the variables above. Each push to `main` deploys again.
3. **First owner and seed, from any browser.** With `DIL_BOOTSTRAP_ADMIN_KEY` set on Render, open
   `/setup` on the live site while it has no accounts, paste that key, and create the owner account.
   Then open `/owner` > Maintenance and run **Load the starter library**. `/setup` closes for good once
   one account exists. The same steps also work from your computer:
   ```bash
   node --env-file=.env apps/cli/src/index.ts seed
   DIL_NEW_PASSWORD='a long password' node --env-file=.env apps/cli/src/index.ts create-user you@example.com --role admin
   ```
4. **Check.** `https://YOUR-RENDER-ADDRESS/api/v1/health` should answer `{"ok":true,"database":"up",…}`,
   and the address itself should open the portal.
5. **Email, before opening sign-up.** Create a Resend account and an API key with sending access.
   Set `DIL_MAIL_DRIVER=resend`, `RESEND_API_KEY` and `DIL_MAIL_FROM`. Resend's test sender only
   reaches your own address; to mail anyone, verify a domain in Resend. Then set `DIL_SIGNUP=open`.
6. **Later, R2.** Create a private bucket and an API token with Object Read & Write on it, add the four
   `R2_` variables, and set `DIL_STORAGE_DRIVER=r2`.

## Change to a custom domain

The site's own address lives in one place: the `DIL_PUBLIC_URL` setting on Render (read in `packages/core/src/config.ts` as `publicBaseUrl`). Every absolute link the service writes comes from it: sign-in and media links, the MCP answers, `/llms.txt`, `/agents.md`, the design skill, the catalogue, the site checklist, Copy for AI bundles and the sample-site API. The portal, the Premium pieces and the sample sites use relative links only, so they follow whatever address serves them.

If `DIL_PUBLIC_URL` is not set, the service falls back to Render's own `RENDER_EXTERNAL_URL` (the onrender.com address), so links never point at localhost on Render.

To move to a custom domain (for example `https://library.example.com`):
1. In Render, open the service, then Settings, Custom Domains, and add the domain. Add the DNS record Render shows at your domain registrar and wait until Render says the certificate is issued.
2. In Render, Environment: set `DIL_PUBLIC_URL` to the new address (https, no trailing slash) and save. Render restarts the service.
3. Open `<new address>/llms.txt` and check that its links start with the new address.
4. Agents connected over MCP should switch to `<new address>/mcp`. The old onrender.com address keeps working, so nothing breaks while they move.

The address is also written in README.md, docs/delivery-report.md and the example in render.yaml, for people to read; change those when convenient. `vercel.json` holds an unfilled placeholder for an optional Vercel front end and is not used on Render.

## Workspaces, plans and the owner

- Everything that existed before workspaces belongs to the shared library (`WSP-0001`). Its approved
  items are open to everyone; every other workspace is private to its members and its API keys.
- Accounts that were admins before this change are owners of the service. The owner panel is at
  `/owner`: plans, suspensions, all accounts and the full audit log.
- Plans are Free and Team, with limits on people, API keys, imports, references and agent requests.
  Billing is off: there are no prices, and the owner moves a workspace between plans.
- Agent requests are counted per workspace API key; people using the portal are not counted.
- The owner panel's **Maintenance** section runs a fixed list of actions from any browser: apply
  migrations, load the starter library, release stuck jobs, and copy the HyperUI pilot. Each asks you to type its name and is
  written to the audit log. There is no way to run a script or a shell command from the portal, on
  purpose: one stolen session would otherwise control the server.
- **Send a reference** (first tab of the import centre) takes a page address, up to 10 screenshots
  and a note for the reviewer. Each item lands in the review queue.
- **Copy the HyperUI pilot** copies 20 components from HyperUI (MIT licence) as drafts. The server
  checks the kit's own licence file first, then keeps the markup and classes and replaces all text
  with lorem ipsum, photos with one placeholder, and logos and brand icons with plain shapes. Links
  point nowhere and scripts and outside fonts are removed. Each draft records the source file, the
  licence, the attribution and every change, and waits in the curation studio for your approval.
  With `DIL_CAPTURE_ENGINE=static` the drafts have code but no preview pictures. The code is kept in
  the database, so it survives a restart; the pictures need lasting storage (R2).
  From a computer: `node scripts/pilot-kit.ts hyperui <path-to-a-hyperui-checkout>`.

## When the server is asleep

Render's free plan stops a web service after 15 minutes with no requests and takes about a minute
to start it again. Neon's free plan also stops its compute after 5 idle minutes and wakes in about a
second. The app is built for that:

- **Nothing lives only in memory.** Sessions, jobs, imports and the audit log are in Postgres; files
  are in the bucket. Rate-limit counters reset on restart, which is harmless.
- **Health checks.** `/healthz` answers as soon as the process runs (Render's health check uses it).
  `/api/v1/health` also checks the database and answers 503 while it can't reach it.
- **The portal waits instead of failing.** While the server wakes, the portal shows "Waking up the
  server" and retries reads for up to about two and a half minutes. The very first page load after
  a sleep waits on Render itself, which may show its own loading page until the service is up. A change (save, import, sign-in) is held until a health check
  passes and is then sent once, so it is never sent twice.
- **Jobs survive a sleep.** The worker runs inside the API. A job that was running when Render
  stopped is picked up again after `DIL_WORKER_STALE_MS` (15 minutes by default). The worker only
  checks for jobs while the API is awake, so it doesn't keep Render or Neon running.
- **Agents.** The first MCP or REST call after a sleep can take up to a minute. Agents should use a
  timeout of at least 90 seconds, or call `/healthz` first.

## Limits I couldn't check

- Live screenshots need Chromium, which Render's free Node runtime doesn't have, so imports there use
  the static engine. Use uploads, or run captures locally against the same Neon database and bucket.

## Node or Docker on Render

Use **Node** (what `render.yaml` sets up). It builds in a couple of minutes and starts fast.

Docker (`infra/docker/Dockerfile`) also works: it adds Chromium, so live screenshots are possible.
The image is much larger, builds and wakes more slowly, and Chromium may not fit in a free
instance's memory. If you pick Docker, set the same environment variables, leave the start command
empty, and set `DIL_CAPTURE_ENGINE=auto`.
