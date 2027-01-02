import { supabase, SUPABASE_UNAVAILABLE_MESSAGE } from "../supabase";
import { FormEvent, useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

export type Mode = "login" | "signup" | "forgot" | "reset";

const field = "w-full rounded-xl border border-white/15 bg-bg2 p-3";

export default function Auth({ mode }: { mode: Mode }) {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState(false);
  const [checking, setChecking] = useState(mode === "reset");
  const [validSession, setValidSession] = useState(false);

  const go = useNavigate();
  const location = useLocation();

  const notice = (
    location.state as { message?: string } | null
  )?.message;

  const callbackError = new URLSearchParams(
    location.search
  ).get("error");

  useEffect(() => {
    if (mode !== "reset") return;

    let active = true;

    async function checkSession() {
      try {
        if (!supabase) throw new Error(SUPABASE_UNAVAILABLE_MESSAGE);

        const { data, error } = await supabase.auth.getUser();

        if (!active) return;

        if (error || !data.user) {
          setMsg("Invalid or expired reset link. Request a new one.");
          setValidSession(false);
        } else {
          setValidSession(true);
        }
      } catch (err) {
        if (active) {
          setMsg(
            err instanceof Error
              ? err.message
              : "Unable to verify your session. Please try again."
          );
        }
      } finally {
        if (active) setChecking(false);
      }
    }

    void checkSession();

    return () => {
      active = false;
    };
  }, [mode]);

  // FORGOT PASSWORD
  if (mode === "forgot") {
    async function submitForgot(
      e: FormEvent<HTMLFormElement>
    ) {
      e.preventDefault();
      setBusy(true);
      setMsg("");
      setOk(false);

      const form = new FormData(e.currentTarget);
      const email = String(form.get("email") || "").trim();

      try {
        if (!supabase) throw new Error(SUPABASE_UNAVAILABLE_MESSAGE);

        const { error } =
          await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + "/",
          });

        if (error) throw error;

        setOk(true);
        setMsg(
          "If an account exists for that email, a password reset link is on its way."
        );
      } catch (err) {
        setMsg(
          err instanceof Error
            ? err.message
            : "Unable to send reset email."
        );
      } finally {
        setBusy(false);
      }
    }

    return (
      <form
        onSubmit={submitForgot}
        className="card mx-auto max-w-sm space-y-4"
      >
        <h1 className="text-2xl font-bold">
          Reset your password
        </h1>

        <p className="text-sm text-muted">
          Enter your account email and we’ll send you a
          link to choose a new password.
        </p>

        {callbackError && !msg && (
          <p role="alert" className="text-err">
            {callbackError}
          </p>
        )}

        <label className="block">
          Email
          <input
            name="email"
            type="email"
            required
            className={field}
            autoComplete="email"
          />
        </label>

        <button disabled={busy} className="btn primary w-full">
          {busy ? "Please wait…" : "Send reset link"}
        </button>

        {msg && (
          <p role="alert" className={ok ? "text-ok" : "text-err"}>
            {msg}
          </p>
        )}

        <p className="text-sm text-muted">
          <Link to="/login" className="text-cyan">
            Back to sign in
          </Link>
        </p>
      </form>
    );
  }

  // RESET PASSWORD
  if (mode === "reset") {
    async function submitReset(
      e: FormEvent<HTMLFormElement>
    ) {
      e.preventDefault();

      if (!validSession) return;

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

      if (password.length < 8) {
        setMsg("Password must contain at least 8 characters.");
        setBusy(false);
        return;
      }

      try {
        if (!supabase) throw new Error(SUPABASE_UNAVAILABLE_MESSAGE);

        const { error } = await supabase.auth.updateUser({
          password,
        });

        if (error) throw error;

        const { error: signOutError } =
          await supabase.auth.signOut();

        if (signOutError) {
          setOk(true);
          setMsg(
            "Password updated, but automatic sign-out failed. Please sign out manually."
          );
          return;
        }

        go("/login", {
          replace: true,
          state: {
            message:
              "Password reset successfully. Sign in with your new password.",
          },
        });
      } catch (err) {
        setMsg(
          err instanceof Error
            ? err.message
            : "Unable to reset password."
        );
      } finally {
        setBusy(false);
      }
    }

    if (checking) {
      return (
        <div className="card mx-auto max-w-sm">
          Verifying your reset link...
        </div>
      );
    }

    if (!validSession) {
      return (
        <div className="card mx-auto max-w-sm space-y-4">
          <h1 className="text-2xl font-bold">
            Reset your password
          </h1>

          <p className="text-err">{msg}</p>

          <Link to="/forgot" className="text-cyan">
            Request a new reset link
          </Link>
        </div>
      );
    }

    return (
      <form
        onSubmit={submitReset}
        className="card mx-auto max-w-sm space-y-4"
      >
        <h1 className="text-2xl font-bold">
          Choose a new password
        </h1>

        <label className="block">
          New password
          <input
            name="password"
            type={show ? "text" : "password"}
            required
            minLength={8}
            className={field}
            autoComplete="new-password"
          />
        </label>

        <label className="block">
          Confirm new password
          <input
            name="confirm"
            type={show ? "text" : "password"}
            required
            minLength={8}
            className={field}
            autoComplete="new-password"
          />
        </label>

        <label className="flex gap-2 text-sm">
          <input
            type="checkbox"
            checked={show}
            onChange={() => setShow(!show)}
          />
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
          <Link to="/forgot" className="text-cyan">
            Request a new link
          </Link>
          {" · "}
          <Link to="/login" className="text-cyan">
            Back to sign in
          </Link>
        </p>
      </form>
    );
  }

  // LOGIN AND SIGNUP
  const title = mode === "login" ? "Sign in" : "Create account";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    setOk(false);

    const form = new FormData(e.currentTarget);

    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");

    try {
      if (!supabase) throw new Error(SUPABASE_UNAVAILABLE_MESSAGE);

      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin + "/",
          },
        });

        if (error) throw error;

        if (data.session) {
          go("/dashboard");
        } else {
          setOk(true);
          setMsg("Check your email to confirm your account.");
        }
      } else {
        const { error } =
          await supabase.auth.signInWithPassword({
            email,
            password,
          });

        if (error) throw error;

        go("/dashboard");
      }
    } catch (err) {
      setMsg(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="card mx-auto max-w-sm space-y-4"
    >
      <h1 className="text-2xl font-bold">{title}</h1>

      {notice && (
        <p className="text-ok text-sm">{notice}</p>
      )}

      <label className="block">
        Email
        <input
          name="email"
          type="email"
          required
          className={field}
          autoComplete="email"
        />
      </label>

      <label className="block">
        Password
        <input
          name="password"
          type={show ? "text" : "password"}
          required
          minLength={8}
          className={field}
          autoComplete={
            mode === "login"
              ? "current-password"
              : "new-password"
          }
        />
      </label>

      <label className="flex gap-2 text-sm">
        <input
          type="checkbox"
          checked={show}
          onChange={() => setShow(!show)}
        />
        Show password
      </label>

      <button disabled={busy} className="btn primary w-full">
        {busy ? "Please wait…" : title}
      </button>

      {msg && (
        <p role="alert" className={ok ? "text-ok" : "text-err"}>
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
