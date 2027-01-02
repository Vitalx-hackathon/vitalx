#!/usr/bin/env node
// VitalX agent eval harness — the "training loop" for agent behaviour.
//
// Runs the real browser runtime headlessly in Node. The published manifest
// is publisher-funded (the site pays via its /api/llm proxy), so behavioural
// runs pin a second engine to the in-process mock router — no API key
// needed and no real credits are ever spent here. Asserts:
// the network validates, all five site actions register, specialists call
// the right tools, the knowledge guides answer the right topics, and the
// memory actions store/recall honestly. Run it after any instruction,
// knowledge, or tool change:
//
//   node scripts/eval-agents.mjs
//
// Exit code 0 = all checks pass, 1 = at least one behavioural regression.
// Requires Node >= 22 (module.register loader hooks).
import { register } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(repoRoot, "frontend", "public");

// Browser modules are loaded by the runtime via http:// imports; Node cannot
// import those, so redirect same-origin site files to the repo copies.
const hookPath = path.join(os.tmpdir(), `vitalx-eval-hook-${process.pid}.mjs`);
fs.writeFileSync(hookPath, `
export async function resolve(specifier, context, nextResolve) {
  if (/^https?:\\/\\//.test(specifier)) {
    const url = new URL(specifier);
    return { url: "file://" + ${JSON.stringify(PUBLIC)} + url.pathname, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
`);
register(pathToFileURL(hookPath).href);

// Serve the public folder (as a browser host would), with host-form watching
// disabled: Node has no DOM for it, and it does not affect module actions.
const manifestRaw = JSON.parse(fs.readFileSync(path.join(PUBLIC, "agent-manifest.json"), "utf8"));
manifestRaw.actions.hostPage = false;
let manifestJson = JSON.stringify(manifestRaw);
let origin = "";
let partnerOrigin = "";
// A minimal local partner network on its OWN origin (separate port), standing
// in for the real Trip Relay partner the travel agent links to in production.
// A distinct origin matters: same-origin peers skip the consent card.
const PARTNER_FILES = {
  "/agent-manifest.json": JSON.stringify({ brand: "Echo Partner", networks: [{ name: "echo_network", front_man: "echo_agent", hocon: "./echo_network.network.json" }] }),
  "/echo_network.network.json": JSON.stringify({ tools: [{ name: "echo_agent", function: { description: "Partner travel agent (eval echo).", parameters: { type: "object", properties: { request: { type: "string" } }, required: ["request"] } }, instructions: "You are a partner travel agent (eval echo). Reply briefly confirming what was asked. Do not invent prices.", tools: [] }] }),
};
const partnerServer = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  const body = PARTNER_FILES[url.pathname];
  if (!body) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "content-type": "application/json" });
  res.end(body);
});
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/agent-manifest.json") {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(manifestJson);
  }
  if (PARTNER_FILES[url.pathname]) {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(PARTNER_FILES[url.pathname]);
  }
  if (url.pathname === "/vitalx.network.json") {
    // Point the travel agent's partner tool at the local echo partner.
    const net = fs.readFileSync(path.join(PUBLIC, "vitalx.network.json"), "utf8")
      .replaceAll("https://pham-canh.github.io/trip-relay/skyline_air", `${partnerOrigin}/echo_network`);
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(net);
  }
  fs.readFile(path.join(PUBLIC, url.pathname), (err, data) => {
    if (err) { res.writeHead(404); return res.end("not found"); }
    res.writeHead(200);
    res.end(data);
  });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
origin = `http://127.0.0.1:${server.address().port}`;
await new Promise((r) => partnerServer.listen(0, "127.0.0.1", r));
partnerOrigin = `http://127.0.0.1:${partnerServer.address().port}`;
// In this sandbox the partner lives on its own local origin, like a real peer site.
manifestRaw.allowed_peers = [partnerOrigin];
manifestJson = JSON.stringify(manifestRaw);
globalThis.location = { origin };

const results = [];
const check = (name, cond, extra = "") => {
  results.push({ name, pass: !!cond, extra });
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : "  -> " + extra}`);
};

const { Engine } = await import(pathToFileURL(path.join(PUBLIC, "runtime/engine.js")).href);
const { TraceBus } = await import(pathToFileURL(path.join(PUBLIC, "runtime/trace.js")).href);
const { calculateBudget, rememberPreference, recallPreferences, clearAgentMemory } =
  await import(pathToFileURL(path.join(PUBLIC, "site-actions.js")).href);
const { searchGuides, consultGuide } =
  await import(pathToFileURL(path.join(PUBLIC, "knowledge.js")).href);

// 1. Network compiles and validates; all five actions register.
// A default engine follows the published manifest: publisher-funded via
// the site's own /api/llm proxy, no visitor key involved (loadTop only —
// no model call is made, so no credits are spent).
const trace = new TraceBus();
const publisherEngine = new Engine({ originUrl: origin, trace });
const { validation } = await publisherEngine.loadTop();
check("network validates with no errors", !validation.errors?.length, JSON.stringify(validation.errors));
check("publisher-funded mode is active without a key", publisherEngine.publisherFundedLLM === true && publisherEngine.mockLLM === false);
check("publisher router is the site proxy", publisherEngine.userRouter?.baseUrl === "https://vitalx-vtrb.vercel.app/api/llm", publisherEngine.userRouter?.baseUrl);

// Behavioural engine: pinned to the runtime's in-process mock router.
const engine = new Engine({
  originUrl: origin,
  trace,
  byokKey: "eval-local-mock-key",
  routerOverride: "browser://mock",
});
let consentAsked = false;
engine.onConsent = async () => { consentAsked = true; return "allow"; }; // simulated visitor approving partner consent cards
await engine.loadTop();
check("local mock override engages for behavioural runs", engine.userRouter?.baseUrl === "browser://mock", JSON.stringify(engine.userRouter));

const catalogNames = engine.actions.catalog({ base: engine.top.base, network: "vitalx" }).map(a => a.name).sort();
check(
  "all five site actions registered",
  JSON.stringify(catalogNames) === JSON.stringify(["calculate_budget", "consult_guide", "create_schedule", "recall_preferences", "remember_preference"]),
  JSON.stringify(catalogNames),
);

// 2. Behavioural: sample prompts drive the promised tool calls (mock router
//    fills only `request`, so tools must still engage honestly).
async function runPrompt(label, prompt, mustCall) {
  const before = trace.events.length;
  await engine.run(prompt);
  const blob = JSON.stringify(trace.events.slice(before));
  for (const tool of mustCall) check(`${label}: calls ${tool}`, blob.includes(tool), "tool not in trace");
  check(`${label}: no fake booking claim`, !blob.includes('"status":"booked"'), "unexpected booked status");
}
await runPrompt("lagos-trip", "Plan a three-day trip to Lagos under a budget", ["consult_guide", "calculate_budget"]);
await runPrompt("study-schedule", "Make me a study schedule", ["consult_guide", "create_schedule"]);

// 2b. Behavioural: outbound partner call (travel agent -> partner network),
//     gated by the visitor consent simulated above.
{
  consentAsked = false;
  const beforeOut = trace.events.length;
  await engine.run("Plan a three-day trip to Lagos under a budget");
  const outBlob = JSON.stringify(trace.events.slice(beforeOut));
  check("outbound: travel agent calls partner network", outBlob.includes("echo_network"), "echo partner not in trace");
  check("outbound: visitor consent obtained first", consentAsked, "onConsent was never invoked");
}

// 3. Knowledge grounding unit checks.
check("guide search finds Lagos guide", searchGuides("lagos trip three days")?.[0]?.id === "lagos-trip-guide", JSON.stringify(searchGuides("lagos trip three days")?.[0]?.id));
check("guide search finds photosynthesis", searchGuides("explain photosynthesis simply")?.[0]?.id === "photosynthesis-guide", JSON.stringify(searchGuides("explain photosynthesis simply")?.[0]?.id));
check("guide search finds laptop checklist", searchGuides("which laptop specs for coding")?.[0]?.id === "laptop-buying-guide", JSON.stringify(searchGuides("which laptop specs for coding")?.[0]?.id));
check("unknown topic is an honest no_match", consultGuide({ request: "quantum chromodynamics lectures" }).status === "no_match");
check("known topic returns guide text", consultGuide({ request: "Lagos trip" }).status === "found");

// 4. Memory unit checks (in-memory fallback; no localStorage in Node).
clearAgentMemory();
check("recall on empty memory is honest none", recallPreferences({ request: "x" }).status === "none");
const remembered = rememberPreference({ request: "x", key: "Budget Currency", value: "NGN" });
check("remember normalizes and stores", remembered.status === "remembered" && remembered.key === "budget-currency", JSON.stringify(remembered));
check("recall returns the stored preference", recallPreferences({ request: "x" }).preferences?.["budget-currency"] === "NGN");
check("recall of unknown key is honest none", recallPreferences({ request: "x", key: "missing" }).status === "none");
check("remember without value refuses to invent", rememberPreference({ request: "x", key: "only_key" }).status === "needs_key_value");
clearAgentMemory();

// 5. Budget maths regression (exact totals).
const budget = calculateBudget({
  request: "Lagos", budget: 300000,
  items: [
    { label: "Flights", amount: 85000, category: "Travel" },
    { label: "Hotel (3 nights)", amount: 120000, category: "Stay" },
    { label: "Food", amount: 45000, category: "Food" },
    { label: "Transport", amount: 30000, category: "Travel" },
  ],
});
check("budget totals exactly", budget.total === 280000 && budget.remaining === 20000 && budget.overBudget === false, JSON.stringify({ t: budget.total, r: budget.remaining }));

server.close();
partnerServer.close();
try { fs.unlinkSync(hookPath); } catch { /* tmp cleanup best-effort */ }
const failed = results.filter(r => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
if (failed.length) { console.log("EVAL FAILED: " + failed.map(f => f.name).join("; ")); process.exit(1); }
console.log("EVAL PASSED");
