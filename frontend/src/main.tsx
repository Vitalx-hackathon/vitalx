import { createRoot } from "react-dom/client";
import { HashRouter, Routes, Route } from "react-router-dom";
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
          <Route key={m} path={m} element={<Auth key={m} mode={m} />} />
        ))}
        {["docs", "about"].map((p) => (
          <Route key={p} path={p} element={<Info key={p} page={p} />} />
        ))}
        <Route path="*" element={<Info page="missing" />} />
      </Route>
    </Routes>
  </HashRouter>
);
