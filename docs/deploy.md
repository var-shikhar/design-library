# Deploy on Vercel + Render + Neon

The portal is a static site on **Vercel**. The API, the MCP endpoint and the job worker run as one
service on **Render**. Data lives in **Neon** Postgres, and screenshots live in a hosted bucket
(Cloudflare R2 is the default here).

```
browser / agent ──> Vercel (portal files)
                      │  /api/*, /media/*, /mcp, /healthz are forwarded
                      ▼
                    Render (API + worker) ──> Neon Postgres
                                          └─> R2 bucket
```

Because Vercel forwards the API paths, everything runs on one address: sign-in cookies stay
first-party, and no CORS setup is needed.

## What each place needs

| Setting | Render | Vercel | Notes |
|---|---|---|---|
| `DATABASE_URL`, `DATABASE_DIRECT_URL` | yes | no | Neon pooled and direct strings. Secret. |
| `DIL_PUBLIC_URL` | yes | no | Your Vercel address, `https://…vercel.app`. |
| `DIL_STORAGE_DRIVER` and the R2 (or B2/Supabase) keys | yes | no | Secret. Render's disk is wiped on restart. |
| `DIL_INLINE_WORKER=true` | yes | no | Render's free plan has no worker service. |
| `DIL_CAPTURE_ENGINE=static` | yes | no | No Chromium on Render's Node runtime. |
| `DIL_BOOTSTRAP_ADMIN_KEY` | optional | no | Only if you'd rather create the first admin over the API. Remove afterwards. |
| The Render address | no | in `vercel.json` | Not a secret. Vercel can't read env vars in rewrites. |

Vercel needs no environment variables. Secrets never go in `vercel.json`, `render.yaml` or any file
in the repository.

## Steps

1. **Neon.** Create a project (pick Singapore, or the region nearest your Render region). Copy the
   pooled and the direct connection strings.
2. **R2.** Create a private bucket and an API token with Object Read & Write on it.
3. **Render.** New > Blueprint > this repository. `render.yaml` creates the `design-library-api`
   web service on the free plan. Fill in the values it asks for. For `DIL_PUBLIC_URL` you can put a
   placeholder first and change it once Vercel gives you an address.
4. **Vercel.** Edit `vercel.json`: replace `YOUR-RENDER-SERVICE.onrender.com` (four places) with your
   Render address. Push. Then New Project > import this repository. The build settings come from
   `vercel.json`, so leave them as they are.
5. **Back on Render,** set `DIL_PUBLIC_URL` to the Vercel address and redeploy.
6. **Seed and first admin, from your computer.** Put the Neon strings in your own `.env`, then:
   ```bash
   node --env-file=.env apps/cli/src/index.ts migrate
   node --env-file=.env apps/cli/src/index.ts seed
   DIL_NEW_PASSWORD='a long password' node --env-file=.env apps/cli/src/index.ts create-user you@example.com --role admin
   ```
   With this, you don't need `DIL_BOOTSTRAP_ADMIN_KEY` at all.
7. **Check.** `https://YOUR-VERCEL-ADDRESS/api/v1/health` should answer `{"ok":true,"database":"up",…}`.

## When the server is asleep

Render's free plan stops a web service after 15 minutes with no requests and takes about a minute
to start it again. Neon's free plan also stops its compute after 5 idle minutes and wakes in about a
second. The app is built for that:

- **Nothing lives only in memory.** Sessions, jobs, imports and the audit log are in Postgres; files
  are in the bucket. Rate-limit counters reset on restart, which is harmless.
- **Health checks.** `/healthz` answers as soon as the process runs (Render's health check uses it).
  `/api/v1/health` also checks the database and answers 503 while it can't reach it.
- **The portal waits instead of failing.** While the server wakes, the portal shows "Waking up the
  server" and retries reads for up to about two and a half minutes. Vercel waits up to 120 seconds
  for the first byte from Render. A change (save, import, sign-in) is held until a health check
  passes and is then sent once, so it is never sent twice.
- **Jobs survive a sleep.** The worker runs inside the API. A job that was running when Render
  stopped is picked up again after `DIL_WORKER_STALE_MS` (15 minutes by default). The worker only
  checks for jobs while the API is awake, so it doesn't keep Render or Neon running.
- **Agents.** The first MCP or REST call after a sleep can take up to a minute. Agents should use a
  timeout of at least 90 seconds, or call `/healthz` first.

## Limits I couldn't check

- I could not find Vercel's request size limit for forwarded requests. Uploads up to 25 MB are
  allowed by the API; if large uploads fail on the live site, the limit is Vercel's.
- Live screenshots need Chromium, which Render's free Node runtime doesn't have, so imports there use
  the static engine. Use uploads, or run captures locally against the same Neon database and bucket.

## Node or Docker on Render

Use **Node** (what `render.yaml` sets up). It builds in a couple of minutes and starts fast.

Docker (`infra/docker/Dockerfile`) also works: it adds Chromium, so live screenshots are possible.
The image is much larger, builds and wakes more slowly, and Chromium may not fit in a free
instance's memory. If you pick Docker, set the same environment variables, leave the start command
empty, and set `DIL_CAPTURE_ENGINE=auto`.
