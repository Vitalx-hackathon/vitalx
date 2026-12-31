import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import RuntimeStatus from "../components/RuntimeStatus";
import {
  getStoredEvents,
  isDemoMode,
  mountAssistant,
  runtime,
  sendViaMountedChat,
  unmountAssistant,
} from "../runtime/runtime-client";

const FALLBACK_PROMPTS = [
  "Plan a three-day trip to Lagos under a budget",
  "Make me a study schedule",
  "Explain how photosynthesis works, simply",
  "Help me compare two budget laptops",
];
import type { Agent, ApprovalRequest, ExecutionEvent } from "../types/contracts";

/**
 * Command center: the official assistant UI (public/runtime) mounted
 * right in this page via the adapter, so chat, model settings, and
 * consent cards are part of the app — no leaving to a separate page.
 * The standalone ./assistant.html page still works and shares the same
 * saved model setup (BYOK profiles are stored by the runtime itself).
 */
export function Command() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [approval, setApproval] = useState<ApprovalRequest | null>(null);
  const [demo, setDemo] = useState(false);
  const [samples, setSamples] = useState<string[]>(FALLBACK_PROMPTS);
  const [chipNote, setChipNote] = useState("");

  // Sample prompts come from the published manifest (agent-manifest.json),
  // so publishers can change them without touching this page.
  useEffect(() => {
    let alive = true;
    fetch("./agent-manifest.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((m) => {
        const q: unknown = m?.networks?.[0]?.sample_queries;
        if (alive && Array.isArray(q) && q.length) {
          setSamples(q.filter((s): s is string => typeof s === "string" && !!s));
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  function runSample(query: string) {
    setChipNote("");
    const sent = hostRef.current ? sendViaMountedChat(hostRef.current, query) : false;
    if (!sent) setChipNote("The chat is still loading — try again in a moment.");
  }

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let alive = true;
    setLoading(true);
    mountAssistant(host)
      .then(() => {
        if (!alive) return;
        setLoading(false);
        setDemo(isDemoMode());
      })
      .catch((e) => {
        if (!alive) return;
        setLoading(false);
        setError((e as Error).message);
      });
    const unsubscribe = runtime.subscribe((e) => {
      if (e.stage === "awaiting_approval" && e.approval) setApproval(e.approval);
      if (e.stage === "completed" || e.stage === "failed") setApproval(null);
    });
    return () => {
      alive = false;
      unsubscribe();
      unmountAssistant(host);
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="glow text-4xl font-bold">Command center</h1>
        <span className="text-sm text-muted">
          Runtime: <RuntimeStatus />
        </span>
      </div>
      <p className="text-sm text-muted">
        Try an example, type your own request, or add your AI model key under ⚙ AI model
        settings in the chat for real answers. Requests are delegated by the VitalX assistant
        to its specialist agents, running entirely in your browser.
      </p>

      {demo && (
        <p className="card border-cyan/50 text-sm" role="status">
          <b className="text-cyan">Demo mode — no key needed.</b> Responses are simulated so you
          can watch the assistant delegate to its specialist agents. Add your own key in ⚙ AI
          model settings inside the chat for real answers.
        </p>
      )}

      <div className="space-y-2">
        <p className="text-sm text-muted">Try an example:</p>
        <div className="flex flex-wrap gap-2">
          {samples.map((s) => (
            <button
              key={s}
              type="button"
              className="btn text-sm"
              disabled={loading || !!error}
              onClick={() => runSample(s)}
            >
              {s}
            </button>
          ))}
        </div>
        {chipNote && <p className="text-sm text-warn">{chipNote}</p>}
      </div>

      {approval && (
        <div className="card space-y-2 border-warn/60" role="alert">
          <h2 className="font-semibold text-warn">Approval needed</h2>
          <p className="text-sm">
            <b>{approval.requester}</b> ({approval.origin}) — {approval.reason}
          </p>
          {!!approval.data.length && <p className="text-sm text-muted">“{approval.data[0]}”</p>}
          <div className="flex gap-2">
            <button
              className="btn primary"
              onClick={() => {
                runtime.decide(approval.id, true);
                setApproval(null);
              }}
            >
              Allow
            </button>
            <button
              className="btn"
              onClick={() => {
                runtime.decide(approval.id, false);
                setApproval(null);
              }}
            >
              Decline
            </button>
          </div>
        </div>
      )}

      {loading && <p className="card text-muted">Loading the official runtime…</p>}
      {error && (
        <div className="card space-y-2">
          <p className="text-err">Runtime failed to load: {error}</p>
          <p className="text-sm text-muted">
            You can also open it as a standalone page:{" "}
            <a className="text-cyan underline" href="./assistant.html">
              assistant.html
            </a>
          </p>
          <button className="btn primary" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      )}
      <div ref={hostRef} className="card min-h-[480px]" aria-label="VitalX assistant chat" />
    </div>
  );
}

/** Runtime monitor: live status, the loaded network, and recent executions. */
export function Runtime() {
  const [agents, setAgents] = useState<Agent[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [feed, setFeed] = useState<ExecutionEvent[]>(() => getStoredEvents().slice().reverse());

  useEffect(() => runtime.subscribe((e) => setFeed((prev) => [e, ...prev].slice(0, 20))), []);

  async function load() {
    setBusy(true);
    setError("");
    try {
      setAgents(await runtime.loadNetwork(""));
    } catch (e) {
      setError((e as Error).message);
      setAgents(null);
    }
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      <h1 className="glow text-4xl font-bold">Runtime monitor</h1>
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-muted">Status</p>
          <b className="text-2xl text-warn">
            <RuntimeStatus />
          </b>
        </div>
        <button className="btn primary" disabled={busy} onClick={load}>
          {busy ? "Loading network…" : "Load agent network"}
        </button>
      </div>

      {error && <p className="card text-err">{error}</p>}

      {agents && (
        <div className="card space-y-2">
          <h2 className="text-xl font-semibold">Loaded network ({agents.length} agents)</h2>
          <ul className="space-y-1 text-sm">
            {agents.map((a) => (
              <li key={a.name} className="flex flex-wrap gap-x-3">
                <b className="capitalize">{a.name.replace(/_/g, " ")}</b>
                <span className="text-muted">{a.description}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card space-y-2">
        <h2 className="text-xl font-semibold">Executions and logs</h2>
        {!feed.length ? (
          <p className="text-muted">
            None yet. Send the assistant a message and its execution trace will appear here and
            under <Link className="text-cyan" to="/activity">Recent activity</Link>.
          </p>
        ) : (
          <ol className="space-y-1 text-sm">
            {feed.map((e) => (
              <li key={e.id} className="flex flex-wrap gap-x-3">
                <span className="capitalize text-cyan">{e.stage}</span>
                {e.agent && <span className="capitalize">{e.agent.replace(/_/g, " ")}</span>}
                {e.detail && <span className="text-muted">{e.detail}</span>}
                <time className="ml-auto text-xs text-muted" dateTime={e.at}>
                  {new Date(e.at).toLocaleTimeString()}
                </time>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
