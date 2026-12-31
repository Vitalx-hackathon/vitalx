import { createRoot } from "react-dom/client";
import { HashRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Auth, { Mode } from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import "./styles/index.css";
const auth:Mode[]=["login","signup","forgot","reset"];
createRoot(document.getElementById("root")!).render(
  <HashRouter><Routes><Route element={<Layout/>}>
    <Route index element={<Home/>}/><Route path="dashboard" element={<Dashboard/>}/>
    {auth.map(m=><Route key={m} path={m} element={<Auth key={m} mode={m}/>}/>)}
    <Route path="*" element={<p className="card text-muted">This page is not built yet.</p>}/>
  </Route></Routes></HashRouter>);
