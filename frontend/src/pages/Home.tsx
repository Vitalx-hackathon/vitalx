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
      <div><h1 className="glow text-5xl font-bold md:text-6xl">One Web. Many Agents. Infinite Possibilities.</h1>
        <p className="my-5 text-lg text-muted">Discover, connect and collaborate with AI agents across the web.</p>
        <div className="flex flex-wrap gap-3"><Link className="btn primary" to="/assistant">Try the live demo</Link><Link className="btn" to="/agents">Explore Agents</Link><button className="btn" onClick={()=>document.getElementById("discover")?.scrollIntoView({behavior:"smooth"})}>Discover VITALX</button></div><p className="mt-3 text-sm text-muted">Demo runs instantly with simulated responses — no AI key needed. Add your own key in the assistant for real answers.</p></div>
      <Network/>
    </section>
    <section>
      <h2 className="mb-2 text-3xl font-bold">Ask VitalX</h2>
      <p className="mb-4 text-muted">The assistant runs right here in your browser: it delegates to travel, research, shopping, finance and productivity agents, and its finance and productivity specialists have real tools (exact budget maths, a downloadable calendar file). No key needed to try it — add your own in ⚙ AI model settings for real answers.</p>
      <div ref={hostRef} className="card min-h-[420px] p-2"/>
      {chatError&&<p className="mt-2 text-sm text-err">Assistant failed to load: {chatError}</p>}
    </section>
    <section id="discover"><h2 className="mb-5 text-3xl font-bold">How VitalX works</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{steps.map(([t,d],i)=><div key={t} className="card"><b className="glow text-4xl">{i+1}</b><h3 className="mt-2 text-xl font-semibold">{t}</h3><p className="text-muted">{d}</p></div>)}</div></section>
  </div>;
}
