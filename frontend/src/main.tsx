import { createRoot } from "react-dom/client";
import { HashRouter, Routes, Route } from "react-router-dom";
import { supabase, SUPABASE_UNAVAILABLE_MESSAGE } from "./supabase";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Auth, { Mode } from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Agents from "./pages/Agents";
import Connections from "./pages/Connections";
import Activity from "./pages/Activity";
import Info from "./pages/Info";
import { Command, Runtime } from "./pages/Command";
import Demo from "./pages/Demo";
import "./styles/index.css";
import "./styles/anim.css";
import "./styles/theme.css";

const auth: Mode[] = ["login", "signup", "forgot", "reset"];

async function initializeApp() {
  const params = new URLSearchParams(
    window.location.hash.substring(1)
  );

  const type = params.get("type");
  const authError = params.get("error");

  if (authError) {
    const message =
      params.get("error_description") ||
      "This authentication link is invalid or expired.";

    window.history.replaceState(
      null,
      "",
      "/#/forgot?error=" + encodeURIComponent(message)
    );
  } else if (params.has("access_token")) {
    if (!supabase) {
      window.history.replaceState(
        null,
        "",
        "/#/forgot?error=" +
          encodeURIComponent(SUPABASE_UNAVAILABLE_MESSAGE)
      );
    } else {
      // Never let a failed session check stop the app from rendering.
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error || !data.session) {
          window.history.replaceState(
            null,
            "",
            "/#/forgot?error=" +
              encodeURIComponent("Invalid or expired authentication link.")
          );
        } else if (type === "recovery") {
          window.history.replaceState(null, "", "/#/reset");
        } else {
          window.history.replaceState(null, "", "/#/dashboard");
        }
      } catch {
        window.history.replaceState(
          null,
          "",
          "/#/forgot?error=" +
            encodeURIComponent("Invalid or expired authentication link.")
        );
      }
    }
  }

  createRoot(document.getElementById("root")!).render(
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="assistant" element={<Command />} />
          <Route path="demo" element={<Demo />} />
          <Route path="runtime" element={<Runtime />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="agents" element={<Agents />} />
          <Route path="connections" element={<Connections />} />
          <Route path="activity" element={<Activity />} />

          {auth.map((m) => (
            <Route
              key={m}
              path={m}
              element={<Auth key={m} mode={m} />}
            />
          ))}

          {["docs", "about"].map((p) => (
            <Route
              key={p}
              path={p}
              element={<Info key={p} page={p} />}
            />
          ))}

          <Route path="*" element={<Info page="missing" />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}

void initializeApp();
