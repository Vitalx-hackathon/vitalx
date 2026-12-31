import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Activity, BookOpen, Cpu, Link2, Search, Sparkles } from "lucide-react";
import RuntimeStatus from "../components/RuntimeStatus";
import { apiUrl, authHeaders } from "../api";

const actions = [
  ["/assistant", "Command center", Sparkles],
  ["/agents", "Discover agents", Search],
  ["/connections", "My connections", Link2],
  ["/runtime", "Runtime monitor", Cpu],
  ["/activity", "Recent activity", Activity],
  ["/docs", "Documentation", BookOpen],
] as const;

export default function Dashboard() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const go = useNavigate();

  useEffect(() => {
    if (!sessionStorage.getItem("token")) {
      go("/login");
      return;
    }
    fetch(apiUrl("me"), { headers: authHeaders() })
      .then(async (r) => {
        if (r.status === 401 || r.status === 403) throw new Error("session-expired");
        if (!r.ok) throw new Error("server");
        return r.json();
      })
      .then((d) => setEmail(d.email))
      .catch((e: Error) => {
        if (e.message === "session-expired") {
          sessionStorage.clear();
          go("/login");
        } else {
          // Network/server problem (e.g. a static-only deployment with no
          // API behind it) — keep the token, show what's wrong.
          setError(
            "Couldn't reach the VitalX server to load your dashboard. If you're on the static demo deployment, sign-in needs the API — see the README for deployment options."
          );
        }
      });
  }, [go]);

  async function out() {
    await fetch(apiUrl("me"), { method: "DELETE", headers: authHeaders() }).catch(() => {});
    sessionStorage.clear();
    go("/");
  }

  if (error)
    return (
      <div className="card space-y-3">
        <p className="text-err">{error}</p>
        <button className="btn" onClick={out}>
          Sign out
        </button>
      </div>
    );
  if (!email) return <p className="animate-pulse text-muted">Loading your dashboard…</p>;

  return (
    <div className="space-y-5">
      <div className="card bg-gradient-to-br from-violet/40 to-blue/10">
        <p className="text-muted">Welcome back</p>
        <h1 className="glow break-all text-3xl font-bold">{email.split("@")[0]}</h1>
        <p className="my-3 text-sm">
          Runtime: <RuntimeStatus />
        </p>
        <Link to="/assistant" className="btn primary">
          Open command center
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {actions.map(([to, t, Icon]) => (
          <Link key={to} to={to} className="card space-y-3">
            <Icon className="text-cyan" size={28} />
            <p className="font-semibold">{t}</p>
          </Link>
        ))}
      </div>
      <button className="btn" onClick={out}>
        Sign out
      </button>
    </div>
  );
}
