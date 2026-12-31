import type {
  Agent,
  ApprovalRequest,
  ExecutionEvent,
  RuntimeClient,
  RuntimeStatus,
} from "../types/contracts";

/**
 * Adapter between the React shell and the official browser runtime that
 * ships, unchanged, in `public/runtime/` (see that folder's README).
 *
 * The runtime is loaded lazily from `<base>runtime/index.js` and driven
 * headlessly through its public API:
 *   - `Engine` / `TraceBus` from index.js — `loadTop()` loads and compiles
 *     the published network (agent-manifest.json → vitalx.network.json),
 *     `run(text)` executes a turn on the visitor's own model key.
 *   - BYOK setup (key/router/model saved by the assistant's own settings
 *     panel) is read with the runtime's byok.js helpers, so a key added in
 *     the assistant is the key this adapter uses too.
 *   - TraceBus events are projected onto ExecutionEvents for subscribers
 *     (Activity page, runtime monitor) and persisted to localStorage.
 *   - Cross-network consent (`engine.onConsent`) becomes an
 *     `awaiting_approval` event; `decide()` answers it. When the full
 *     assistant UI is mounted (see mountAssistant) the runtime's own
 *     consent card handles approvals instead.
 *
 * Nothing here fakes success: errors from the runtime propagate to the
 * caller and are reflected in `status()`.
 */

// Minimal shapes for the untyped runtime modules (public/, not bundled).
type RuntimeModules = {
  Engine: new (opts: Record<string, unknown>) => any; // eslint-disable-line @typescript-eslint/no-explicit-any
  TraceBus: new () => any; // eslint-disable-line @typescript-eslint/no-explicit-any
  boot: (root: HTMLElement, opts: Record<string, unknown>) => Promise<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
};
type ByokModule = {
  getSelectedByokProfile: () => any; // eslint-disable-line @typescript-eslint/no-explicit-any
  loadTabByokSetup: (saved?: any) => { key?: string; router?: string; model?: string }; // eslint-disable-line @typescript-eslint/no-explicit-any
};

const ACTIVITY_KEY = "vitalx-activity-v1";
const ACTIVITY_LIMIT = 100;

let currentStatus: RuntimeStatus = hasStoredByokKey() ? "initializing" : "needs_config";
const statusListeners = new Set<() => void>();
const listeners = new Set<(e: ExecutionEvent) => void>();

let engine: any = null; // eslint-disable-line @typescript-eslint/no-explicit-any
let enginePromise: Promise<any> | null = null; // eslint-disable-line @typescript-eslint/no-explicit-any
let uiMounted = false;
let pending: { approval: ApprovalRequest; resolve: (approved: boolean) => void } | null = null;
let seq = 0;
let currentTaskId = "runtime";

/** The runtime files are bundled with the site, so at most we are waiting
 * on configuration (a model key), never "not installed". This cheap probe
 * only picks the initial status before the (heavy) runtime module loads. */
function hasStoredByokKey(): boolean {
  try {
    if (
      sessionStorage.getItem("nsweb-byok-tab-key") ||
      sessionStorage.getItem("nsweb-byok-key")
    )
      return true;
    const store = JSON.parse(localStorage.getItem("nsweb-byok-profiles-v1") || "null");
    const selected = (store?.profiles || []).find((p: any) => p.id === store?.selectedId); // eslint-disable-line @typescript-eslint/no-explicit-any
    return !!selected?.key;
  } catch {
    return false;
  }
}

function siteBase(): string {
  // Directory of the current page, e.g. "/" on Vercel/localhost or "/vitalx/"
  // on GitHub Pages. Hash-router routes don't affect this.
  return new URL("./", location.href).href;
}

function setStatus(next: RuntimeStatus) {
  if (next === currentStatus) return;
  currentStatus = next;
  statusListeners.forEach((l) => l());
}

function emit(partial: Partial<ExecutionEvent> & { stage: ExecutionEvent["stage"] }) {
  const event: ExecutionEvent = {
    id: partial.id ?? `evt-${Date.now()}-${++seq}`,
    at: partial.at ?? new Date().toISOString(),
    taskId: partial.taskId || currentTaskId,
    agent: partial.agent || "",
    stage: partial.stage,
    detail: partial.detail,
    approval: partial.approval,
  };
  persistEvent(event);
  listeners.forEach((l) => {
    try {
      l(event);
    } catch {
      /* a broken listener must not break the runtime */
    }
  });
  return event;
}

function persistEvent(event: ExecutionEvent) {
  try {
    const stored = getStoredEvents();
    stored.push(event);
    localStorage.setItem(ACTIVITY_KEY, JSON.stringify(stored.slice(-ACTIVITY_LIMIT)));
  } catch {
    /* storage full/blocked: events still reach live subscribers */
  }
}

export function getStoredEvents(): ExecutionEvent[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(ACTIVITY_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function clearStoredEvents() {
  try {
    localStorage.removeItem(ACTIVITY_KEY);
  } catch {
    /* ignore */
  }
}

function attachTrace(trace: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
  trace.addEventListener("event", (message: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    const ev = message.detail;
    const at = new Date(ev.wall || Date.now()).toISOString();
    const base = { at, taskId: ev.id || currentTaskId, agent: ev.agent || "" };
    if (ev.kind === "compile" && ev.phase === "start")
      emit({ ...base, stage: "discovering", detail: "Loading the VitalX agent network…" });
    else if (ev.kind === "run" && ev.phase === "start") {
      currentTaskId = ev.id || currentTaskId;
      emit({ ...base, taskId: currentTaskId, stage: "processing", detail: String(ev.input || "").slice(0, 160) });
    } else if (ev.kind === "agent" && ev.phase === "start")
      emit({ ...base, stage: "connecting", agent: ev.agent || "", detail: ev.network || undefined });
    else if (ev.kind === "tool" && ev.phase === "start")
      emit({ ...base, stage: "processing", detail: `Calling ${ev.tool || "a tool"}…` });
    else if (ev.kind === "consent")
      emit({ ...base, stage: "awaiting_approval", detail: String(ev.peerOrigin || "Partner network approval needed") });
    else if (ev.phase === "end" && ev.kind === "agent" && ev.status === "error")
      emit({ ...base, stage: "failed", detail: String(ev.error || "Agent failed") });
    else if (ev.phase === "end" && ev.kind === "run") {
      if (ev.status === "error")
        emit({ ...base, stage: "failed", detail: String(ev.error || "Execution failed") });
      else emit({ ...base, stage: "completed", detail: String(ev.answerPreview || "Done").slice(0, 200) });
    }
  });
}

async function loadModules(): Promise<{ mod: RuntimeModules; byok: ByokModule }> {
  const base = siteBase();
  const mod = (await import(/* @vite-ignore */ `${base}runtime/index.js`)) as RuntimeModules;
  const byok = (await import(/* @vite-ignore */ `${base}runtime/byok.js`)) as ByokModule;
  return { mod, byok };
}

function needsKey(eng: any): boolean { // eslint-disable-line @typescript-eslint/no-explicit-any
  if (eng.mockLLM || eng.publisherFundedLLM) return false;
  return !(eng.byokKey && eng.byokKey !== "demo");
}

function syncStatusAfterLoad(eng: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
  if (currentStatus === "running") return;
  setStatus(needsKey(eng) ? "needs_config" : "ready");
}

function headlessConsent(info: any): Promise<string> { // eslint-disable-line @typescript-eslint/no-explicit-any
  return new Promise((resolve) => {
    const approval: ApprovalRequest = {
      id: `approval-${Date.now()}-${++seq}`,
      requester: String(info.peerLabel || info.peerOrigin || "Partner network"),
      origin: String(info.peerOrigin || ""),
      data: info.requestText ? [String(info.requestText)] : [],
      reason: "This network wants to contact another hosted agent network on your behalf.",
      action: "Contact partner network",
      effect: "write",
    };
    pending = { approval, resolve: (approved) => resolve(approved ? "allow" : "decline") };
    emit({
      stage: "awaiting_approval",
      agent: approval.requester,
      detail: approval.reason,
      approval,
    });
  });
}

async function ensureEngine(): Promise<any> { // eslint-disable-line @typescript-eslint/no-explicit-any
  if (engine && engine.top) return engine;
  if (enginePromise) return enginePromise;
  enginePromise = (async () => {
    setStatus("network_loading");
    try {
      const { mod, byok } = await loadModules();
      const base = siteBase();
      const setup = byok.loadTabByokSetup(byok.getSelectedByokProfile());
      const trace = new mod.TraceBus();
      attachTrace(trace);
      engine = new mod.Engine({
        originUrl: base.replace(/\/$/, ""),
        trace,
        sandboxWorkerUrl: `${base}runtime/sandbox-worker.js`,
        byokKey: setup.key || undefined,
        routerOverride: setup.router || undefined,
        modelOverride: setup.model || undefined,
      });
      engine.onConsent = headlessConsent;
      await engine.loadTop();
      syncStatusAfterLoad(engine);
      return engine;
    } catch (err) {
      engine = null;
      const message = err instanceof Error ? err.message : String(err);
      setStatus(/fetch|load|network/i.test(message) ? "network_unavailable" : "config_error");
      throw err instanceof Error ? err : new Error(message);
    } finally {
      enginePromise = null;
    }
  })();
  return enginePromise;
}

async function loadNetwork(url: string): Promise<Agent[]> {
  if (url) {
    // A published network file (e.g. ./vitalx.network.json): fetch and map
    // its tools. This path needs no model key and no runtime boot.
    emit({ stage: "discovering", taskId: "network-load", detail: `Loading network from ${url}` });
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Network file returned ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data.tools)) throw new Error("The network file has no tools list");
    const origin = (() => {
      try {
        return new URL(url, location.href).origin;
      } catch {
        return location.origin;
      }
    })();
    const agents: Agent[] = data.tools.map((t: any) => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
      name: String(t.name),
      description: String(t.function?.description || t.instructions || ""),
      origin,
      capabilities: Array.isArray(t.tools) ? t.tools.map(String) : [],
    }));
    emit({
      stage: "completed",
      taskId: "network-load",
      detail: `Loaded ${agents.length} agents`,
    });
    return agents;
  }
  const eng = await ensureEngine();
  const specs: any[] = Array.from(eng.top.network.specMap.values()); // eslint-disable-line @typescript-eslint/no-explicit-any
  return specs.map((spec) => ({
    name: String(spec.name),
    description: String(spec.function?.description || spec.instructions || "").slice(0, 200),
    origin: String(eng.top.base),
    capabilities: Array.isArray(spec.tools) ? spec.tools.map(String) : [],
  }));
}

async function send(message: string): Promise<string> {
  const eng = await ensureEngine();
  if (needsKey(eng)) {
    setStatus("needs_config");
    throw new Error(
      "No AI model key is configured yet. Open the assistant and add your key under ⚙ AI model settings, then try again."
    );
  }
  setStatus("running");
  try {
    const text = await eng.run(message);
    if (currentStatus === "running") setStatus("ready");
    return String(text ?? "");
  } catch (err) {
    setStatus("failed");
    throw err instanceof Error ? err : new Error(String(err));
  }
}

/**
 * Mount the official assistant UI (chat, settings, consent cards) into a
 * container element, sharing the singleton engine with send() above.
 * Pair with unmountAssistant on page teardown.
 */
export async function mountAssistant(container: HTMLElement): Promise<void> {
  if (uiMounted) return;
  setStatus("network_loading");
  try {
    const { mod } = await loadModules();
    const base = siteBase();
    const booted = await mod.boot(container, {
      originUrl: base.replace(/\/$/, ""),
      sandboxWorkerUrl: `${base}runtime/sandbox-worker.js`,
    });
    engine = booted.engine;
    attachTrace(booted.trace);
    uiMounted = true;
    syncStatusAfterLoad(engine);
  } catch (err) {
    setStatus(/fetch|load|network/i.test(String((err as Error)?.message || "")) ? "network_unavailable" : "config_error");
    throw err;
  }
}

/**
 * True when the loaded engine is running on the browser mock router
 * (agent-manifest.json: llm_router.mock) — i.e. no visitor key is in
 * effect and answers are simulated. Once a visitor saves a real key in
 * the assistant's ⚙ settings, the runtime upgrades to the BYOK router
 * and this returns false. Used to label demo mode honestly in the UI.
 */
export function isDemoMode(): boolean {
  return !!engine?.mockLLM;
}

/**
 * Send a prompt through the mounted assistant chat UI (fills its input
 * and clicks Send), so sample-prompt chips drive exactly the same path
 * as a visitor typing. Returns false when the chat isn't mounted/ready.
 */
export function sendViaMountedChat(container: HTMLElement, text: string): boolean {
  const input = container.querySelector<HTMLInputElement>("#ns-input");
  const button = container.querySelector<HTMLButtonElement>("#ns-send");
  if (!input || !button || input.disabled || button.disabled) return false;
  input.value = text;
  input.focus();
  button.click();
  return true;
}

export function unmountAssistant(container: HTMLElement) {
  container.innerHTML = "";
  uiMounted = false;
  // Headless send() calls from now on get adapter-mediated approvals.
  if (engine) engine.onConsent = headlessConsent;
}

export const runtime: RuntimeClient = {
  status: () => currentStatus,
  onStatusChange: (listener) => {
    statusListeners.add(listener);
    return () => {
      statusListeners.delete(listener);
    };
  },
  pendingApproval: () => pending?.approval ?? null,
  loadNetwork,
  send,
  decide: (approvalId, approved) => {
    if (pending && pending.approval.id === approvalId) {
      const { resolve } = pending;
      pending = null;
      resolve(approved);
    }
  },
  subscribe: (listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
