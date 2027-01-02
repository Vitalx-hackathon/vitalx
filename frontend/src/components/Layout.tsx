
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { supabase } from "../supabase";

export const links: [string, string][] = [
  ["/", "Home"],
  ["/agents", "Explore agents"],
  ["/assistant", "Assistant"],
  ["/demo", "Guided demo"],
  ["/about", "About"],
  ["/docs", "Documentation"],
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

  const nav = signedIn
    ? [...links, ["/dashboard", "Dashboard"] as [string, string]]
    : links;

  return (
    <>
      <header className="border-b border-white/10 bg-bg2 px-5 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="text-xl font-bold tracking-widest">
            VITALX
          </Link>

          <button
            className="lg:hidden"
            aria-label="Toggle menu"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>

        <nav
          className={`${open ? "flex" : "hidden"} mt-3 flex-col gap-3 lg:flex lg:flex-row lg:gap-6`}
        >
          {nav.map(([to, label]) => (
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

          {!loading && !signedIn && (
            <NavLink
              to="/login"
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                isActive ? "text-cyan" : "text-muted"
              }
            >
              Sign in
            </NavLink>
          )}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10">
        <Outlet />
      </main>

      <footer className="space-y-2 border-t border-white/10 p-5 text-sm text-muted">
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
      </footer>
    </>
  );
}
