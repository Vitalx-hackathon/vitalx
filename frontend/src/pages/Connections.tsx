import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bot } from "lucide-react";
import { runtime } from "../runtime/runtime-client";
import type { Agent } from "../types/contracts";

const STORAGE_KEY = "vitalx-connections-v1";

function loadTrusted(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

/**
 * “My connections”: the agents in the published VitalX network, with a
 * per-agent trust preference saved on this device. Trust is a local
 * preference record — the assistant runtime itself runs the whole
 * published network under the visitor's key and its own consent cards;
 * this page is where you review who is in it before delegating.
 */
export default function Connections() {
  const [agents, setAgents] = useState<Agent[] | null>(null);
  const [trusted, setTrusted] = useState<Record<string, boolean>>(loadTrusted);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    runtime
      .loadNetwork("./vitalx.network.json")
      .then((list) => alive && setAgents(list))
      .catch((e) => alive && setError((e as Error).message));
    return () => {
      alive = false;
    };
  }, []);

  function toggle(name: string) {
    setTrusted((prev) => {
      const next = { ...prev, [name]: !(prev[name] ?? name === "vitalx_assistant") };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* preference just won't persist */
      }
      return next;
    });
  }

  if (error) return <p className="card text-err">Could not load the agent network: {error}</p>;
  if (!agents) return <p className="text-muted">Loading your connections…</p>;

  const trustedCount = agents.filter((a) => trusted[a.name] ?? a.name === "vitalx_assistant").length;

  return (
    <div className="space-y-4">
      <h1 className="glow text-4xl font-bold">My connections</h1>
      <p className="text-muted">
        {trustedCount} of {agents.length} agents in the VitalX network are marked trusted on this
        device. The assistant still asks before contacting any partner network, and you can
        change these choices any time.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {agents.map((a) => {
          const isFront = a.name === "vitalx_assistant";
          const isTrusted = trusted[a.name] ?? isFront;
          const Icon = Bot;
          return (
            <div key={a.name} className="card space-y-2">
              <div className="flex items-start justify-between gap-3">
                <span className="float inline-block rounded-2xl bg-gradient-to-br from-violet to-blue p-3">
                  <Icon />
                </span>
                {isFront && (
                  <span className="rounded-full border border-cyan/50 px-3 py-1 text-xs text-cyan">
                    Front assistant
                  </span>
                )}
              </div>
              <h2 className="text-lg font-semibold capitalize">{a.name.replace(/_/g, " ")}</h2>
              <p className="text-sm text-muted">{a.description}</p>
              {!!a.capabilities.length && (
                <p className="text-xs text-muted">Delegates to: {a.capabilities.join(", ")}</p>
              )}
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={isTrusted}
                  onChange={() => toggle(a.name)}
                  aria-label={`Trust ${a.name}`}
                />
                Trusted on this device
              </label>
              <Link className="btn primary" to="/assistant">
                Use in assistant
              </Link>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted">
        Looking for more agents? <Link className="text-cyan" to="/agents">Explore agents</Link> —{" "}
        the list there comes from the same published network file.
      </p>
    </div>
  );
}
