# VitalX

**One Web. Many Agents. Infinite Possibilities.**

VitalX is a hackathon project for the [Open Agentic Web Challenge](https://github.com/cognizant-ai-labs/agentic-web):
instead of one mega-assistant, a front agent delegates each request to a
specialist agent — travel, research, shopping, finance, productivity —
running entirely in the visitor's browser with the visitor's own AI model
key (BYOK). The site shows what each agent did.

- **Live (frontend-only demo):** https://vitalx-hackathon.github.io/vitalx/
- **Stack:** React 18 + Vite + TypeScript + Tailwind (frontend) ·
  Django 5 + DRF (auth API) · official nsdeploy browser runtime in
  `frontend/public/runtime/` (copied unchanged — see its README).

## What it does

| Page | What it is |
|---|---|
| Home (`/`) | Pitch, animated network illustration, how-it-works steps |
| Explore agents (`/agents`) | The 5 specialist agents from `vitalx.network.json`, searchable/filterable by category |
| Command center (`/assistant`) | The official assistant chat, mounted in-app: ask for a trip plan, a study schedule, … and watch delegation happen |
| My connections (`/connections`) | Agents in the published network + per-agent trust choices saved on this device |
| Runtime monitor (`/runtime`) | Runtime status, load/inspect the compiled network, live execution log |
| Recent activity (`/activity`) | Persisted history (latest 100 events) of agent executions on this device |
| Docs / About (`/docs`, `/about`) | Documentation and project story |
| Sign in / Create account / Forgot / Reset | Token auth against the Django API, including email-based password reset |

## Architecture

```
frontend/                  Vite + React SPA (HashRouter)
  src/api.ts               API base-URL resolution (same-origin /api, or VITE_API_BASE_URL)
  src/runtime/runtime-client.ts
                           Adapter: lazy-loads public/runtime/, drives its
                           Engine headlessly (loadTop/run), mounts its UI
                           (mountAssistant), projects TraceBus events to
                           ExecutionEvents, persists activity, routes
                           consent approvals through decide()
  src/types/contracts.ts   RuntimeClient / Agent / ExecutionEvent contracts
  public/runtime/          Official browser runtime (do not edit)
  public/agent-manifest.json   Brand, network pointer, LLM router (Otari), policy
  public/vitalx.network.json   The agent network: vitalx_assistant front-man +
                               travel/research/shopping/finance/productivity
  public/assistant.html    Standalone assistant page (same runtime + BYOK storage)

backend/                   Django 5 + DRF token-auth API
  config/                  settings (env-driven), wsgi/asgi, urls
  api/                     health, signup, login, me, password-reset
                           (request/confirm), change-password + tests
```

Auth flow: `POST /api/signup|login` returns a DRF token, stored in
`sessionStorage`; `GET /api/me` validates it (Dashboard), `DELETE /api/me`
logs out. Password reset: `POST /api/password-reset` always replies with
the same generic message (no account enumeration), emails a signed,
single-use link to `FRONTEND_URL/#/reset?email=…&token=…`;
`POST /api/password-reset/confirm` sets the new password and invalidates
existing tokens.

The agent runtime needs **no server to execute the network**: networks
are published as JSON + manifest and executed in the browser. A visitor
can add their own key (Otari/OpenRouter/etc.) in the assistant's ⚙ AI
model settings; keys are stored only in that browser's localStorage and
sent only to the chosen provider.

**Real AI for keyless visitors (publisher-funded):**
`agent-manifest.json` declares `llm_router.publisher_funded: true` with
`base_url` pointing at the site's own Django proxy
(`https://vitalx.vercel.app/api/llm`), so visitors get real model
answers with no key at all. The proxy (`POST /api/llm/chat/completions`)
holds the site's Otari key **server-side only** (`OTARI_API_KEY` env
var — see `backend/.env.example`), forces a cheap model
(`OTARI_MODEL`, default `alibaba/qwen3.8-flash`), caps `max_tokens`,
rate-limits per IP, validates the request shape, and streams the
provider's SSE response back untouched. A visitor's own key is never
sent to the proxy (the runtime strips it for publisher-funded routers);
visitors who save a key in ⚙ settings upgrade directly to
`llm_router.byok_router` (Otari) or their chosen provider instead. The
Command center offers one-click sample prompts (from the manifest's
`sample_queries`). If `OTARI_API_KEY` is unset on the server, the proxy
returns an honest plain-language "not switched on" message and the rest
of the site is unaffected.

**Real tools (site actions):** specialists can also call deterministic
tools that run in the visitor's browser, registered by
`frontend/public/site-actions.js` (loaded via the manifest's
`actions.module`) and exposed through toolbox agents in
`vitalx.network.json`: `calculate_budget` — the finance agent's exact
itemised budget calculator (totals, category subtotals, largest item,
remaining vs budget; it refuses to invent amounts and asks for itemised
costs instead) — and `create_schedule` — the productivity agent builds a
calendar and downloads it as an `.ics` file for Google/Apple/Outlook
calendar import. The funded model fills in the structured items from
the conversation; the tool calls (with honest "needs items" receipts)
are watchable in the Runtime monitor. Nothing is booked
or bought by these tools. The budget calculator is also shared with other
agent sites through the action bridge (`bridge/bridge-actions.js`,
pointed to by `actions.bridge` in the manifest): any site running
VitalX's network remotely gets the same exact calculator and domain guides for its agents. The
schedule download is deliberately not shared (writes are never shared
with every caller), and neither is memory. Outbound, the travel agent may ask a linked partner
travel network — Trip Relay / Skyline Air
(`https://pham-canh.github.io/trip-relay/skyline_air`, allowlisted via the
manifest's `allowed_peers`) — after the visitor consents on a card; only
dates, cities and budget range are sent, never personal details.

The agents are also "trained" for this architecture, without training
model weights (the funded model is a hosted Otari model; visitors may
bring their own key instead): specialists consult
built-in domain guides (`consult_guide`, `frontend/public/knowledge.js`
— Lagos trips, budgeting in Nigeria, study methods, laptop specs, simple
science; all cost figures labelled estimates), remember preferences the
user states in this browser only (`remember_preference` /
`recall_preferences` — currency, budget limits, schedule style), and
follow tuned instructions. Behaviour is regression-checked headlessly
with `node scripts/eval-agents.mjs` (no key needed).

**Hackathon conformance (Open Agentic Web Challenge, Stage 1):** judges
run the challenge repo's `conformance/check_site.mjs` (Node 22 + Chrome)
against the submitted URL — it reads the published files cross-origin and
drives the page in headless Chrome. Run it the same way before submitting:

```bash
node conformance/check_site.mjs https://vitalx.vercel.app/
# optional: also verifies one real model request, with your own low-limit key
CONFORMANCE_OTARI_API_KEY=<key> node conformance/check_site.mjs https://vitalx.vercel.app/
```

Submit the site root URL (the assistant chat is embedded on the home
page) or `https://vitalx.vercel.app/assistant.html`. The public agent
files are served with `Access-Control-Allow-Origin: *` via `vercel.json`
`headers`, so other sites can read the manifest and network file and call
the network; the GitHub Pages mirror cannot set headers, so submit the
Vercel URL. Because the site is publisher-funded, the page check
runs keyless against the site's own `/api/llm` proxy; setting
`CONFORMANCE_OTARI_API_KEY` additionally verifies one real model
request directly at the `byok_router`. `--files-only` always ends FAIL
by design because it skips the page check, even when every file check
passes.

**Flagship demo:** the `/demo` route is a guided five-beat walkthrough
(Lagos trip end to end — grounded planning, exact budget maths, a
consent-gated partner call, on-device memory, a downloadable calendar
file) with one-click prompts into the live chat. `docs/DEMO.md` holds
the shot-by-shot recording script for the submission video.

## Run locally

You need Python 3.11+ and Node 20+.

```bash
# 1) Backend (terminal 1)
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 8000
```

```bash
# 2) Frontend (terminal 2)
cd frontend
npm install
npm run dev        # http://localhost:5173 — Vite proxies /api to Django :8000
```

Then open http://localhost:5173, create an account, and open the
Command center to try the assistant (add a model key under ⚙).

Configuration is environment-driven — see `.env.example` (repo root) and
`backend/.env.example`. Highlights: `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`,
`DATABASE_URL` (unset = local SQLite; set = Postgres, e.g. Supabase),
`FRONTEND_URL` (used in reset emails), SMTP vars (`EMAIL_HOST`, …).

**Password reset locally:** with no SMTP server, set
`EMAIL_USE_CONSOLE=true` (or `DJANGO_DEBUG=true`) and reset links are
printed to the Django console. For faster local testing
set `PASSWORD_RESET_EXPOSE_TOKEN_IN_RESPONSE=true`; the `/forgot` page
then shows the reset link directly. Never enable that in production.

> **Debug mode:** `DJANGO_DEBUG` defaults to **false** everywhere —
> set `DJANGO_DEBUG=true` in your shell only when you want verbose local
> error pages while debugging, and never in production.

Tests:

```bash
cd backend && python manage.py test     # API: auth, reset, change-password
cd frontend && npm run build            # typecheck + production build
```

## Deployment

### Option A — GitHub Pages (frontend only, already set up)

`.github/workflows/pages.yml` builds `frontend/` and publishes it to
https://vitalx-hackathon.github.io/vitalx/ on every push to `main`.
This is a **static demo**: agent browsing and the assistant work (with a
visitor's own model key), but account features need the API and will
show a “couldn't reach the server” message — there is no backend on
GitHub Pages.

### Option B — Vercel (frontend + backend, one project)

`vercel.json` deploys two services from this repo: `frontend` (Vite) at
`/*` and `backend` (Django) at `/api/*`, so the browser calls its own
origin's `/api/...`. Steps:

1. Import this repo in Vercel (it reads `vercel.json` automatically).
2. Set environment variables (Production + Preview): at minimum
   `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=false`,
   `DJANGO_ALLOWED_HOSTS` (your domain), `FRONTEND_URL` (your domain),
   and `DATABASE_URL` (see Supabase below). `VERCEL_URL`-derived hosts
   and CSRF origins are handled automatically.
3. Create the database tables once against that `DATABASE_URL`:
   `DATABASE_URL=… python backend/manage.py migrate`
   (serverless deploys don't run migrations for you).
4. Optionally set `EMAIL_HOST` etc. so password-reset emails deliver.

### Database: Supabase (recommended Postgres)

The backend needs any Postgres via `DATABASE_URL`; Supabase works well:
create a project (e.g. `vitalx`), then copy its connection string from
Project Settings → Database (the **pooler** string, port 6543, is best
for serverless), set it as `DATABASE_URL`, and run `migrate` as above.
Locally, leaving `DATABASE_URL` unset uses SQLite instead.

### Option C — Any Django host

`backend/Procfile` (`gunicorn config.wsgi` + release `migrate`) works on
Heroku/Railway/Render-style platforms; point the frontend's
`VITE_API_BASE_URL` at it if it isn't behind the same domain/rewrite.
