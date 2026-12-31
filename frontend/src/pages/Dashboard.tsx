import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Activity, BookOpen, Cpu, Link2, Search, Sparkles } from "lucide-react";
import RuntimeStatus from "../components/RuntimeStatus";
const actions=[["/assistant","Command center",Sparkles],["/agents","Discover agents",Search],["/connections","My connections",Link2],["/runtime","Runtime monitor",Cpu],["/activity","Recent activity",Activity],["/docs","Documentation",BookOpen]] as const;
export default function Dashboard(){
  const [email,setEmail]=useState("");
  const go=useNavigate();
  const headers={Authorization:"Token "+sessionStorage.getItem("token")};
  useEffect(()=>{if(!sessionStorage.getItem("token")){go("/login");return}
    fetch("/api/me",{headers}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>setEmail(d.email)).catch(()=>{sessionStorage.clear();go("/login")})},[]);
  async function out(){await fetch("/api/me",{method:"DELETE",headers}).catch(()=>{});sessionStorage.clear();go("/")}
  if(!email)return <p className="animate-pulse text-muted">Loading your dashboard…</p>;
  return <div className="space-y-5">
    <div className="card bg-gradient-to-br from-violet/40 to-blue/10"><p className="text-muted">Welcome back</p><h1 className="glow break-all text-3xl font-bold">{email.split("@")[0]}</h1>
      <p className="my-3 text-sm">Runtime: <RuntimeStatus/></p><Link to="/assistant" className="btn primary">Open command center</Link></div>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3">{actions.map(([to,t,Icon])=><Link key={to} to={to} className="card space-y-3"><Icon className="text-cyan" size={28}/><p className="font-semibold">{t}</p></Link>)}</div>
    <button className="btn" onClick={out}>Sign out</button>
  </div>;
}
