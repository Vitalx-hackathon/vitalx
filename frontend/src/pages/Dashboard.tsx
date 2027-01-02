import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  BookOpen,
  Cpu,
  Link2,
  Search,
  Sparkles,
} from "lucide-react";
import RuntimeStatus from "../components/RuntimeStatus";
import { supabase } from "../supabase";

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
  const [loading, setLoading] = useState(true);
  const go = useNavigate();

  useEffect(() => {
    let active = true;

    async function checkUser() {
      try {
        if (!supabase) {
          if (active) go("/login", { replace: true });
          return;
        }

        const { data, error } = await supabase.auth.getUser();

        if (!active) return;

        if (error || !data.user) {
          go("/login", { replace: true });
          return;
        }

        setEmail(data.user.email || "");
      } catch {
        if (active) {
          setError("Unable to load your account. Please try again.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    checkUser();

    const subscription = supabase
      ? supabase.auth.onAuthStateChange((event) => {
          if (event === "SIGNED_OUT") {
            go("/login", { replace: true });
          }
        }).data.subscription
      : null;

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [go]);

  async function out() {
    if (!supabase) {
      go("/login", { replace: true });
      return;
    }

    const { error } = await supabase.auth.signOut();

    if (error) {
      setError(error.message);
      return;
    }

    go("/login", { replace: true });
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

  if (loading)
    return (
      <p className="animate-pulse text-muted">
        Loading your dashboard…
      </p>
    );

  if (!email) return null;

  return (
    <div className="space-y-5">
      <div className="card bg-gradient-to-br from-violet/40 to-blue/10">
        <p className="text-muted">Welcome back</p>

        <h1 className="glow break-all text-3xl font-bold">
          {email.split("@")[0]}
        </h1>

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
