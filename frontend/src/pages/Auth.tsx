import { FormEvent, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiUrl } from "../api";

export type Mode = "login" | "signup" | "forgot" | "reset";
const field = "w-full rounded-xl border border-white/15 bg-bg2 p-3";

/** Query params after the hash route, e.g. #/reset?email=a@b.c&token=… */
function hashParams(): URLSearchParams {
  const hash = window.location.hash;
  const q = hash.indexOf("?");
  return new URLSearchParams(q >= 0 ? hash.slice(q + 1) : "");
}

async function postJson(path: string, body: Record<string, string>) {
  const r = await fetch(apiUrl(path), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  let data: Record<string, string> = {};
  try {
    data = await r.json();
  } catch {
    throw new SyntaxError("unreachable");
  }
  if (!r.ok) throw new Error(data.error ?? data.detail ?? `Request failed (${r.status})`);
  return data;
}

const unreachable = "The server isn't reachable. Start Django (see README) and try again.";

export default function Auth({ mode }: { mode: Mode }) {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState(false);
  const [devToken, setDevToken] = useState<{ email: string; token: string } | null>(null);
  const go = useNavigate();
  const location = useLocation();
  const notice = (location.state as { message?: string } | null)?.message;

  if (mode === "forgot") {
    async function submitForgot(e: FormEvent<HTMLFormElement>) {
      e.preventDefault();
      setBusy(true);
      setMsg("");
      setOk(false);
      setDevToken(null);
      try {
        const email = String(new FormData(e.currentTarget).get("email") || "");
        const data = await postJson("password-reset", { email });
        setOk(true);
        setMsg(data.message || "If an account exists for that email, a password-reset link is on its way.");
        // Local-dev convenience only: the API returns a token directly when
        // PASSWORD_RESET_EXPOSE_TOKEN_IN_RESPONSE is enabled (never in prod).
        if (data.reset_token) setDevToken({ email, token: data.reset_token });
      } catch (err) {
        setMsg(err instanceof SyntaxError ? unreachable : (err as Error).message);
      }
      setBusy(false);
    }
    return (
      <form onSubmit={submitForgot} className="card mx-auto max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">Reset your password</h1>
        <p className="text-sm text-muted">
          Enter your account email and we’ll send you a link to choose a new password.
        </p>
        <label className="block">
          Email<input name="email" type="email" required className={field} autoComplete="email" />
        </label>
        <button disabled={busy} className="btn primary w-full">
          {busy ? "Please wait…" : "Send reset link"}
        </button>
        {msg && (
          <p role="alert" className={ok ? "text-ok" : "text-err"}>
            {msg}
          </p>
        )}
        {devToken && (
          <p className="text-sm text-warn">
            Dev mode: no email was sent, so here is your reset link:{" "}
            <Link
              className="text-cyan underline"
              to={`/reset?email=${encodeURIComponent(devToken.email)}&token=${encodeURIComponent(devToken.token)}`}
            >
              reset your password
            </Link>
          </p>
        )}
        <p className="text-sm text-muted">
          <Link to="/login" className="text-cyan">Back to sign in</Link>
        </p>
      </form>
    );
  }

  if (mode === "reset") {
    const params = hashParams();
    async function submitReset(e: FormEvent<HTMLFormElement>) {
      e.preventDefault();
      setBusy(true);
      setMsg("");
      setOk(false);
      const form = new FormData(e.currentTarget);
      const password = String(form.get("password") || "");
      const confirm = String(form.get("confirm") || "");
      if (password !== confirm) {
        setMsg("Those passwords don't match.");
        setBusy(false);
        return;
      }
      try {
        const data = await postJson("password-reset/confirm", {
          email: String(form.get("email") || ""),
          token: String(form.get("token") || ""),
          password,
        });
        setOk(true);
        setMsg(data.message || "Password reset. You can sign in now.");
        go("/login", { state: { message: "Password reset — sign in with your new password." } });
      } catch (err) {
        setMsg(err instanceof SyntaxError ? unreachable : (err as Error).message);
      }
      setBusy(false);
    }
    return (
      <form onSubmit={submitReset} className="card mx-auto max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">Choose a new password</h1>
        <label className="block">
          Email
          <input name="email" type="email" required className={field} defaultValue={params.get("email") || ""} autoComplete="email" />
        </label>
        <label className="block">
          Reset token
          <input name="token" required className={field} defaultValue={params.get("token") || ""} />
        </label>
        <label className="block">
          New password
          <input name="password" type={show ? "text" : "password"} required minLength={8} className={field} autoComplete="new-password" />
        </label>
        <label className="block">
          Confirm new password
          <input name="confirm" type={show ? "text" : "password"} required minLength={8} className={field} autoComplete="new-password" />
        </label>
        <label className="flex gap-2 text-sm">
          <input type="checkbox" checked={show} onChange={() => setShow(!show)} />
          Show passwords
        </label>
        <button disabled={busy} className="btn primary w-full">
          {busy ? "Please wait…" : "Set new password"}
        </button>
        {msg && (
          <p role="alert" className={ok ? "text-ok" : "text-err"}>
            {msg}
          </p>
        )}
        <p className="text-sm text-muted">
          <Link to="/forgot" className="text-cyan">Request a new link</Link> ·{" "}
          <Link to="/login" className="text-cyan">Back to sign in</Link>
        </p>
      </form>
    );
  }

  const title = mode === "login" ? "Sign in" : "Create account";
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const body = Object.fromEntries(
        Array.from(new FormData(e.currentTarget).entries()).map(([k, v]) => [k, String(v)])
      );
      const data = await postJson(mode, body);
      sessionStorage.setItem("token", data.token);
      go("/dashboard");
    } catch (err) {
      setMsg(err instanceof SyntaxError ? unreachable : (err as Error).message);
    }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="card mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-bold">{title}</h1>
      {notice && <p className="text-ok text-sm">{notice}</p>}
      <label className="block">
        Email<input name="email" type="email" required className={field} autoComplete="email" />
      </label>
      <label className="block">
        Password
        <input name="password" type={show ? "text" : "password"} required minLength={8} className={field} autoComplete={mode === "login" ? "current-password" : "new-password"} />
      </label>
      <label className="flex gap-2 text-sm">
        <input type="checkbox" checked={show} onChange={() => setShow(!show)} />
        Show password
      </label>
      <button disabled={busy} className="btn primary w-full">
        {busy ? "Please wait…" : title}
      </button>
      {msg && (
        <p role="alert" className="text-err">
          {msg}
        </p>
      )}
      <p className="flex flex-wrap gap-4 text-sm text-muted">
        <Link to="/login">Sign in</Link>
        <Link to="/signup">Create account</Link>
        <Link to="/forgot">Forgot password?</Link>
      </p>
    </form>
  );
}
