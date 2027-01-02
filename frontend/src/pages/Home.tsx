import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Network from "../components/Network";
import { mountAssistant, unmountAssistant } from "../runtime/runtime-client";

const steps=[["Discover","Find agents listed in a public network file."],["Connect","Choose which agents you trust."],["Delegate","Give one assistant your task."],["Monitor","Follow what each agent does."]];

export default function Home(){
  const hostRef=useRef<HTMLDivElement>(null);
  const [chatError,setChatError]=useState("");
  useEffect(()=>{
    const host=hostRef.current;
    if(!host)return;
    let alive=true;
    mountAssistant(host).catch((e)=>{if(alive)setChatError((e as Error).message)});
    return ()=>{alive=false;unmountAssistant(host)};
  },[]);
  return <div className="space-y-14">
    <section className="grid items-center gap-8 md:grid-cols-2">
      <div><h1 className="glow text-5xl font-bold md:text-6xl">One request. Five specialist agents.</h1>
        <p className="my-5 text-lg text-muted">VitalX delegates your task to travel, research, shopping, finance and productivity agents — grounded in built-in guides, exact tools, and a partner network you approve first.</p>
        <div className="flex flex-wrap gap-3"><Link className="btn primary" to="/assistant">Ask the assistant</Link><Link className="btn" to="/demo">See guided demo</Link><button className="btn" onClick={()=>document.getElementById("discover")?.scrollIntoView({behavior:"smooth"})}>How it works</button></div><p className="mt-3 text-sm text-muted">Real AI answers, funded by the site — no signup or key needed.</p></div>
      <Network/>
    </section>
    <section>
      <h2 className="mb-2 text-3xl font-bold">Ask VitalX</h2>
      <p className="mb-4 text-muted">This is the full assistant, running in your browser — finance totals your budget exactly with a calculator tool, productivity turns plans into calendar files, and travel can ask a partner site after your approval.</p>
      <div ref={hostRef} className="card min-h-[420px] p-2"/>
      {chatError&&<p className="mt-2 text-sm text-err">Assistant failed to load: {chatError}</p>}
      <p className="mt-3 text-sm"><Link className="text-cyan" to="/assistant">Open the full-screen Assistant →</Link></p>
    </section>
    <section id="discover"><h2 className="mb-5 text-3xl font-bold">How VitalX works</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{steps.map(([t,d],i)=><div key={t} className="card"><b className="glow text-4xl">{i+1}</b><h3 className="mt-2 text-xl font-semibold">{t}</h3><p className="text-muted">{d}</p></div>)}</div></section>
  </div>;
}
