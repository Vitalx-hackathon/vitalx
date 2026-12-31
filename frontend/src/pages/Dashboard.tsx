import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import RuntimeStatus from "../components/RuntimeStatus";
export default function Dashboard(){
  const [email,setEmail]=useState("");
  const go=useNavigate();
  const headers={Authorization:"Token "+sessionStorage.getItem("token")};
  useEffect(()=>{if(!sessionStorage.getItem("token")){go("/login");return}
    fetch("/api/me",{headers}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>setEmail(d.email)).catch(()=>{sessionStorage.clear();go("/login")})},[]);
  async function out(){await fetch("/api/me",{method:"DELETE",headers}).catch(()=>{});sessionStorage.clear();go("/")}
  if(!email)return <p className="text-muted">Loading…</p>;
  return <div className="space-y-6">
    <h1 className="break-words text-3xl font-bold">Welcome back, {email}</h1>
    <div className="card">Runtime: <RuntimeStatus/></div>
    <div className="flex flex-wrap gap-3">{[["/agents","Discover agents"],["/connections","My connections"],["/activity","Activity"],["/docs","Documentation"]].map(([to,t])=><Link key={to} to={to} className="btn">{t}</Link>)}<button className="btn" onClick={out}>Sign out</button></div>
  </div>;
}
