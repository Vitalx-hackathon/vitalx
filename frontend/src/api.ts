// Single place that knows where the Django API lives.
//
// Production (Vercel services / same domain): calls go to "<base>api/…"
// next to the page itself, so the /api/* rewrite routes them to the backend.
// Local dev: Vite proxies /api to Django on :8000 (see vite.config.ts).
// VITE_API_BASE_URL overrides everything (separate API origin).
const explicit = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "");

export function apiUrl(path: string): string {
  const clean = path.replace(/^\//, "");
  if (explicit) return `${explicit}/api/${clean}`;
  const base = import.meta.env.BASE_URL || "./";
  return `${base.endsWith("/") ? base : base + "/"}api/${clean}`;
}

export function authHeaders(): Record<string, string> {
  const token = sessionStorage.getItem("token");
  return token ? { Authorization: `Token ${token}` } : {};
}
