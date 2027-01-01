import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bot } from "lucide-react";
import { icons } from "../components/Network";

interface Def { name:string; function?:{description:string}; tools?:string[]; toolbox?:string }
const toolLabels:Record<string,string>={calculate_budget:"Budget calculator tool (exact totals)",create_schedule:"Calendar file (.ics) tool",consult_guide:"Domain knowledge guides tool",remember_preference:"Memory: save preference tool",recall_preferences:"Memory: recall preferences tool","https://pham-canh.github.io/trip-relay/skyline_air":"Trip Relay partner network (Skyline Air flights)"}
interface Net { metadata?:{categories?:Record<string,string>}; tools:Def[] }
const cats=["All","Travel","Research","Finance","Shopping","Productivity","Education","Developer Tools","Other"];
const field="w-full rounded-xl border border-white/15 bg-bg2 p-3";
const get=async(url:string)=>{const r=await fetch(url);if(!r.ok)throw new Error(url+" returned "+r.status);return r.json()};

export default function Agents(){
  const [net,setNet]=useState<Net>();
  const [front,setFront]=useState("");
  const [error,setError]=useState("");
  const [q,setQ]=useState("");
  const [cat,setCat]=useState("All");
  const [open,setOpen]=useState("");
  useEffect(()=>{(async()=>{
    try{const m=await get("./agent-manifest.json");const n:Net=await get(m.networks[0].hocon);
      if(!Array.isArray(n.tools))throw new Error("The network file has no tools list");
      setFront(m.networks[0].front_man);setNet(n)}
    catch(e){setError((e as Error).message)}
  })()},[]);
  if(error)return <p className="card text-err">Could not load agents: {error}</p>;
  if(!net)return <p className="text-muted">Loading agents…</p>;
  const catOf=(n:string)=>net.metadata?.categories?.[n]??"Other";
  const list=net.tools.filter(a=>!a.toolbox&&a.name!==front&&(cat==="All"||catOf(a.name)===cat)&&
    `${a.name.replace(/_/g," ")} ${a.function?.description??""} ${catOf(a.name)}`.toLowerCase().includes(q.toLowerCase()));
  return <div className="space-y-4">
    <h1 className="glow text-4xl font-bold">Explore agents</h1>
    <p className="text-muted">Agents listed in the VitalX network file. Use them through the VitalX Assistant.</p>
    <input aria-label="Search agents" placeholder="Search agents" value={q} onChange={e=>setQ(e.target.value)} className={field}/>
    <select aria-label="Category" value={cat} onChange={e=>setCat(e.target.value)} className={field}>{cats.map(c=><option key={c}>{c}</option>)}</select>
    {!list.length&&<p className="card">No agents match. Try another search or category.</p>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map(a=><div key={a.name} className="card space-y-2">
      {(()=>{const Icon=icons[catOf(a.name)]??Bot;return <span className="float inline-block rounded-2xl bg-gradient-to-br from-violet to-blue p-4"><Icon/></span>})()}
      <h2 className="text-xl font-semibold capitalize">{a.name.replace(/_/g," ")}</h2>
      <p className="text-sm text-cyan">{catOf(a.name)}</p>
      <p className="text-muted">{a.function?.description}</p>
      <button className="btn" aria-expanded={open===a.name} onClick={()=>setOpen(open===a.name?"":a.name)}>{open===a.name?"Hide details":"View details"}</button>
      <Link className="btn primary ml-2" to="/assistant">Use in assistant</Link>
      
      {open===a.name&&<p className="text-sm text-muted">ID: {a.name}. Tools: {(a.tools??[]).map(t=>toolLabels[t]??t).join(", ")||"none"}. </p>}
    </div>)}</div>
  </div>;
}
