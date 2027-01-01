# VitalX — Session Report: 31 December 2026

## Executive summary

Today VitalX went from a deployed-but-simulated multi-agent demo to a
**conformance-verified, two-way-connected agentic website**: real
deterministic tools, domain knowledge, per-visitor memory, an action
bridge for other sites, a live outbound partner call (consent-gated), a
guided flagship demo, and a committed eval harness. **7 pull requests
merged** (#4–#10), every deployment green throughout (4× Vercel + GitHub
Pages + Render backend). Role audits for Person 3 (Agent Network
Engineer), Person 4 (Backend Developer), and Person 5 (QA, Documentation
& Integration) all verified, with two honest pending items that need a
local machine: the recorded demo video and the full Chrome page-check.

## Timeline of today's work

### Deployment fixes (morning, pre-roadmap)

- Render backend brought live at `vitalx-wwh9.onrender.com`: fixed the
  placeholder start command (`gunicorn config.wsgi`), then diagnosed the
  `400 Bad Request` as missing `DJANGO_ALLOWED_HOSTS` — health confirmed
  working afterwards.
- Standing guidance documented: frontend-only Vercel recipe, secret-key
  generation hygiene (generate locally, never share).

### Step 1 — Zero-setup demo mode (PR #4, merged `18b67e6`)

Manifest published the runtime's `browser://mock` router (+ Otari BYOK
upgrade path), demo banner + 4 one-click sample prompts in Command
Center, "Try the live demo" home CTA. Verified: all router-upgrade
cases, headless delegation trace, build.

### Step 2 — Real tools (PR #5, merged `2fb221c26`)

`site-actions.js` registered two deterministic actions exposed via
toolbox agents: **`calculate_budget`** (exact totals/subtotals/remaining;
honestly refuses to invent amounts) and **`create_schedule`** (builds
and downloads `.ics`). Unit-tested against the real `ActionRegistry`
(e.g. Lagos items = ₦280,000, ₦20,000 remaining of ₦300,000); headless
E2E caught and fixed a parallel-edit race that had dropped the finance
wiring.

### Hackathon conformance hardening (PR #6, merged `f19373bba`)

After the challenge README was shared, the actual spec + checker were
pulled from `cognizant-ai-labs/agentic-web` and VitalX diffed against
it. Found two would-be **FAILs**: missing CORS headers on agent files
(M2/N2) and no chat on the root page for the judges' page check (P1).
Fixed both (`vercel.json` headers; assistant embedded on Home). Ran the
judges' own checker locally: **all 21 file checks PASS**.

### Action bridge (PR #7, merged `c238ccc9f`)

Other agentic sites can now call our network **with** the finance tool:
`bridge/action-bridge.html` + `bridge/agent-manifest.json` +
`bridge-actions.js` sharing `calculate_budget` (read,
`callerOrigins: ["*"]`); `create_schedule` deliberately not shared
(write). Challenge's `check_partner.mjs`: **OK callable**.

### "Agent training" — honest implementation (PR #8, merged `8435d1955`)

No weights trained (BYOK architecture); instead: **`consult_guide`**
knowledge base (Lagos playbook, Nigeria budgeting, study methods, laptop
specs, photosynthesis — estimates labelled),
**`remember/recall_preferences`** on-device memory, tuned specialist
instructions, and a committed regression harness
**`scripts/eval-agents.mjs`**. Bridge extended to guides; memory stays
local-only. Eval v1: 20/20 (caught + fixed a weak guide-match bug).

### Outbound partner call (PR #9, merged `2587f8587`)

Wired a real deployed partner: **Trip Relay / Skyline Air**
(`pham-canh.github.io/trip-relay/skyline_air`) — `allowed_peers`
allowlist, partner URL in `travel_agent` tools with link label,
instructions restricting outbound asks (dates/cities/budget only, once
per request). Eval extended with a local echo partner on its own
origin: **22/22**, including proof that visitor consent is actually
invoked before contact. Conformance N9 PASS; `check_partner` OK in both
directions.

### Step 3 — Flagship demo (PR #10, merged `82a561059`)

Guided `/demo` page (5 beats with one-click prompts into the live chat:
Lagos ask → exact numbers → partner consent → memory teach → calendar
download) + `docs/DEMO.md` shot-by-shot recording script with narration
and fallbacks.

### Verification audits (no code changes)

- *AI-assistant checklist:* assistant development, LLM API integration,
  task execution, tool calling, agent response handling — all in place;
  "agent training" reframed and implemented honestly via PR #8.
- *Person 3 (Agent Network Engineer):* agent discovery, public agent
  JSON configuration, agent-to-agent communication, WebMCP/MCP
  integration (MCP runtime-supported; WebMCP is spec future work),
  agent runtime implementation — verified.
- *Person 4 (Backend Developer):* API development, backend
  architecture, data management, frontend/AI integration, deployment &
  server configuration — verified; fresh **11/11 backend tests**.
- *Person 5 (QA, Documentation & Integration):* tested (fresh backend
  11/11, eval 22/22, build, conformance 21 PASS / 0 FAIL), bugs fixed
  via PR trail, security & reliability checked, documentation
  maintained — verified; screenshots/video prepared (script + guided
  page) but capture pending a local machine; final integration done.

## What exists now

- **6 agents** (coordinator + travel/research/shopping/finance/
  productivity) in public `vitalx.network.json`; **5 site actions**
  (budget calculator, schedule/.ics, knowledge guides, remember,
  recall); **bridge** sharing budget + guides; **1 outbound partner**
  (Trip Relay / Skyline Air).
- **Frontend:** Vite/React/Tailwind SPA — Home (embedded chat),
  Assistant, Guided demo, Runtime monitor, Agents, Connections,
  Activity, Dashboard, Auth (login/signup/reset via Django),
  Docs/About.
- **Backend:** Django 5 + DRF accounts API (health, signup, login,
  me, password reset/change), env-driven settings, Postgres/SQLite,
  WhiteNoise, throttling, secure-cookie defaults.
- **Live:** Vercel (4 projects, all passing — pick one canonical),
  GitHub Pages mirror, Render backend. Canonical submission URL:
  `https://vitalx.vercel.app/`.

## Honest limitations

Demo mode answers are simulated until a visitor saves a key (labelled);
travel/research/shopping are LLM personas (no live booking/prices —
labelled); MCP is runtime-supported but no MCP server is wired; no
browser-E2E suite (Chrome page-check pending a local run); production
env secrets (`DJANGO_SECRET_KEY`, `DATABASE_URL`) are the deployer's to
set in dashboards.

## Remaining steps — the team's

1. **Record the demo** using `docs/DEMO.md` (~15 min; script + guided
   page ready).
2. **Run the full page-check locally:**
   `CONFORMANCE_OTARI_API_KEY=<low-limit key> node conformance/check_site.mjs https://vitalx.vercel.app/`
   (needs Chrome).
3. **DevPost:** register (claims Otari credits, first 100), submit the
   Vercel URL + video link.
4. **Listing PR:** add VitalX to `docs/agentic_websites.md` in the
   challenge repo.
