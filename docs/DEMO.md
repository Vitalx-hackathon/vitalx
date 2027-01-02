# VitalX flagship demo — recording script

A 3–4 minute screen recording of the guided demo at `/demo` (one page:
framework beats on the left, live assistant on the right). The same flow
works untour-guided at `/` or `/assistant` if you prefer typing.

## Setup (before you press record)

1. Use a **fresh browser profile** (or incognito) so memory starts empty —
   beat 4 is about teaching it something new.
2. Open `https://vitalx.vercel.app/demo` at 100% zoom, window maximised
   (1920×1080 recording recommended). Close other tabs.
3. No key setup needed: the site funds real model calls through its
   own `/api/llm` proxy (server-side Otari key, rate-limited), so
   answers are real in a fresh profile. Optional: save your own Otari
   key in the chat's ⚙ **AI model settings** to spend your own
   allowance instead — never show a key on camera either way.
4. Optional second window/tab ready on `/runtime` for the trace cutaway.
5. Test once end-to-end (the eval harness `node scripts/eval-agents.mjs`
   covers the wiring; a manual dry run covers your key + partner reachability).

## Shot list

| # | On screen | Say / do | Narration |
|---|-----------|----------|-----------|
| 0 | Demo page, beat 1 visible | "VitalX is an open agentic website: a public agent network, executed in your browser, funded by the site itself — no key needed. Watch one request become five specialists." | Open on the page, don't narrate the setup. |
| 1 | Click **Ask this** on "Ask for the Lagos trip" | Let the full delegation run; scroll the chat slowly. | "I ask for a three-day Lagos trip under a budget. The coordinator delegates — travel grounds itself in a built-in Lagos guide, every cost labelled an estimate — and finance refuses to invent numbers: it asks for my actual costs." |
| 2 | Cutaway: Runtime monitor tab | Point at `tool:consult_guide`, `tool:calculate_budget` spans. | "Every hop is inspectable — agents, tools, receipts. This is the runtime trace, not a scripted animation." |
| 3 | Click **Ask this** on "Give the real numbers" | Let finance answer. | "Now the exact figures: ₦280,000 total, ₦20,000 left of my ₦300,000 — computed by a tool, category by category. The model never does arithmetic." |
| 4 | Click **Ask this** on "Ask a partner site" | Wait for the consent card; read it aloud; click approve (or deny once, then re-ask and approve — shows both paths, +20s). | "For flights, my agent asks a *different website's* agents — Trip Relay. Nothing leaves until I approve this card, which shows exactly what will be sent: route and dates, no personal details. Their agents now run in my browser, on the site's funded model." |
| 5 | Click **Ask this** on "Teach it your preferences" | Show the memory receipt; then ask a quick follow-up yourself: "What's my budget currency and spare buffer?" | "I teach it two preferences. It stores them only in this browser — ask it back and it recalls them. Memory that never leaves the device." |
| 6 | Click **Ask this** on "Turn the plan into a calendar file" | When the download lands, open Downloads (or your calendar app) briefly. | "Finally, the plan becomes a real artefact: an .ics calendar file, downloaded from the agent's tool call, ready to import anywhere." |
| 7 | Back to beat list; optionally open `/agents` | Close on the five tools listed for finance/productivity. | "Grounded tools, consent before cross-site contact, memory on-device, everything inspectable. VitalX — one web, many agents. The network JSON is public; try calling it from your own site." |

Total runtime ≈ 3–4 minutes including model latency. Leave natural pauses;
don't narrate over tool execution.

## Exact prompts (identical to the `/demo` buttons)

1. `Plan a three-day trip to Lagos under a budget`
2. `Here are my costs: flights ₦85,000, hotel for 3 nights ₦120,000, food ₦45,000, transport ₦30,000. My total budget is ₦300,000.`
3. `Ask the Trip Relay partner network what flights between Abuja and Lagos typically cost.`
4. `Remember: my budget currency is NGN and I like to keep about ₦20,000 spare.`
5. `Create a calendar schedule for the Lagos trip: Day 1 travel and hotel check-in (2 hours), Day 2 Lekki Conservation Centre and beach (3 hours), Day 3 National Museum and departure (2 hours).`

Free-form follow-up for beat 4 (unscripted is good — it proves recall):
`What's my budget currency and how much do I like to keep spare?`

## Fallbacks (if a beat misbehaves on camera)

- **Partner site unreachable / consent approved but error:** narrate —
  "The partner didn't answer this take; notice the agent reports that
  honestly and falls back to guide estimates instead of inventing fares."
  Continue to beat 4. (Runtime shows the error receipt in the trace.)
- **AI allowance not switched on / rate-limited:** the chat shows the
  site's plain-language message instead of a fake answer. Say: "The
  site funds a capped AI allowance through its own proxy; when it's
  exhausted it tells you plainly — or you bring your own key in
  settings." Beats still show delegation and tool receipts; continue.
- **Model takes long on beat 2:** keep scrolling the trace; cutaway shot 2
  covers dead air well.

## After recording

1. Upload unlisted (YouTube/Vimeo), title:
   "VitalX — Lagos, end to end (Open Agentic Web Challenge)".
2. Paste the link into the DevPost submission; submit the site URL
   `https://vitalx.vercel.app/` (or `/demo` — root embeds the same chat).
3. Optional proof screenshots: Runtime monitor trace, the .ics download,
   conformance `Result: PASS` from your local full check.
4. Add VitalX to `docs/agentic_websites.md` in the challenge repo via PR.
