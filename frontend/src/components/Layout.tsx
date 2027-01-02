
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { supabase } from "../supabase";

export const links: [string, string][] = [
  ["/assistant", "Assistant"],
  ["/demo", "Guided demo"],
  ["/agents", "Agents"],
  ["/docs", "Docs"],
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(!!session);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return (
    <>
      <header className="border-b border-white/10 bg-bg2 px-5 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="text-xl font-bold tracking-widest">
            VITALX
          </Link>

          <div className="flex items-center gap-3">
            {!loading && !signedIn && (
              <Link to="/login" className="btn" onClick={() => setOpen(false)}>
                Sign in
              </Link>
            )}
            {signedIn && (
              <Link
                to="/dashboard"
                className="btn"
                onClick={() => setOpen(false)}
              >
                Dashboard
              </Link>
            )}

            <button
              className="lg:hidden"
              aria-label="Toggle menu"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>

        <nav
          className={`${open ? "flex" : "hidden"} mt-3 flex-col gap-3 lg:flex lg:flex-row lg:gap-6`}
        >
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                isActive ? "text-cyan" : "text-muted"
              }
            >
              {label}
            </NavLink>
          ))}

        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10">
        <Outlet />
      </main>

      <footer className="space-y-3 border-t border-white/10 p-5 text-sm text-muted">
        <p className="flex flex-wrap gap-4">
          {["about", "docs"].map((p) => (
            <Link key={p} to={"/" + p} className="capitalize">
              {p}
            </Link>
          ))}

          <a href="https://github.com/cognizant-ai-labs/agentic-web">
            Official challenge repository
          </a>
        </p>

        <p className="flex flex-wrap items-center gap-4">
          <span className="font-semibold text-white/70">Inspect:</span>
          <Link to="/runtime">Live trace</Link>
          <Link to="/activity">Activity</Link>
          <Link to="/connections">Connections</Link>
        </p>
      </footer>
    </>
  );
}
