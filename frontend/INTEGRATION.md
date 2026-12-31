# Integration notes

Contracts are in `src/types/contracts.ts`.

| Contract | Owner |
|---|---|
| Runtime setup, network loading | Person 1 and 3 |
| Messages, execution events | Person 2 |
| Approvals, errors | Person 1, 2 and 4 |

## Status: wired

The official runtime (`public/runtime/`, copied unchanged per the challenge
README — do not edit it) is integrated via the adapter in
`src/runtime/runtime-client.ts`:

- `mountAssistant(el)` boots the runtime's own chat UI into the Command
  center page (`/#/assistant`) using `boot()` from `runtime/index.js`.
  The standalone `public/assistant.html` page boots the same runtime.
- Headless use (`runtime.send()`, `runtime.loadNetwork()`) drives the same
  singleton `Engine` directly: `loadTop()` compiles the network published
  in `agent-manifest.json`, `run(text)` executes a turn.
- Model key/router/model come from the runtime's BYOK storage
  (`runtime/byok.js`: `getSelectedByokProfile` + `loadTabByokSetup`), so a
  key saved in the assistant's ⚙ settings applies everywhere. Without a
  key (and without a mock/publisher-funded router) the adapter reports
  `needs_config` and refuses to send, rather than faking an answer.
- `TraceBus` events are projected onto `ExecutionEvent`s
  (`src/types/contracts.ts`), delivered to `runtime.subscribe(...)`
  listeners, and persisted (latest 100) for the Activity page.
- Cross-network consent: with the chat UI mounted, the runtime's own
  consent card handles it. Headlessly, `engine.onConsent` is routed to an
  `awaiting_approval` event and answered via `runtime.decide(id, approved)`.

Run: `npm install` then `npm run dev` (the `/api` proxy to Django on
:8000 is configured in `vite.config.ts`).
