import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { clearStoredEvents, getStoredEvents, runtime } from "../runtime/runtime-client";
import type { ExecutionEvent } from "../types/contracts";

const stageColor: Record<ExecutionEvent["stage"], string> = {
  discovering: "text-cyan",
  awaiting_approval: "text-warn",
  connecting: "text-cyan",
  processing: "text-blue",
  completed: "text-ok",
  failed: "text-err",
};

/**
 * Recent agent activity on this device: every runtime execution projected
 * by the adapter (and persisted locally, capped at 100 events). Events
 * appear live while this page is open.
 */
export default function Activity() {
  const [events, setEvents] = useState<ExecutionEvent[]>(() => getStoredEvents().slice().reverse());

  useEffect(() => {
    return runtime.subscribe((e) => setEvents((prev) => [e, ...prev].slice(0, 100)));
  }, []);

  function clear() {
    clearStoredEvents();
    setEvents([]);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="glow text-4xl font-bold">Recent activity</h1>
        {!!events.length && (
          <button className="btn" onClick={clear}>
            Clear history
          </button>
        )}
      </div>
      {!events.length ? (
        <div className="card space-y-3">
          <p className="text-muted">No agent activity yet on this device.</p>
          <p className="text-sm text-muted">
            Ask the assistant something and what each agent does will show up here.
          </p>
          <Link className="btn primary" to="/assistant">
            Open the assistant
          </Link>
        </div>
      ) : (
        <ol className="space-y-2">
          {events.map((e) => (
            <li key={e.id} className="card flex flex-wrap items-baseline gap-x-3 gap-y-1 py-3">
              <span className={`font-semibold capitalize ${stageColor[e.stage]}`}>{e.stage}</span>
              {e.agent && <span className="capitalize">{e.agent.replace(/_/g, " ")}</span>}
              {e.detail && <span className="text-sm text-muted">{e.detail}</span>}
              <time className="ml-auto text-xs text-muted" dateTime={e.at}>
                {new Date(e.at).toLocaleTimeString()}
              </time>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
