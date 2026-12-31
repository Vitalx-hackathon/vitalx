import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { runtime } from "../runtime/runtime-client";
export const links:[string,string][]=[["/","Home"],["/agents","Explore agents"],["/network","Agent network"],["/about","About"],["/docs","Documentation"],["/settings","LLM settings"],["/login","Sign in"],["/signup","Get started"]];
export default function Layout(){
  const [open,setOpen]=useState(false);
  return <>
    <header className="border-b border-white/10 bg-bg2 px-5 py-4">
      <div className="flex items-center justify-between"><Link to="/" className="text-xl font-bold tracking-widest">VITALX</Link>
        <button className="lg:hidden" aria-label="Toggle menu" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></div>
      <nav className={`${open?"flex":"hidden"} mt-3 flex-col gap-3 lg:flex lg:flex-row lg:gap-6`}>
        {links.map(([to,label])=><NavLink key={to} to={to} onClick={()=>setOpen(false)} className={({isActive})=>isActive?"text-cyan":"text-muted"}>{label}</NavLink>)}
      </nav>
    </header>
    <main className="mx-auto max-w-5xl px-5 py-10"><Outlet/></main>
    <footer className="space-y-2 border-t border-white/10 p-5 text-sm text-muted">
      <p>Runtime: {runtime.status().replace("_"," ")}</p>
      <p className="flex flex-wrap gap-4">{["about","docs","contact","privacy","terms"].map(p=><Link key={p} to={"/"+p} className="capitalize">{p}</Link>)}<a href="https://github.com/cognizant-ai-labs/agentic-web">Official challenge repository</a></p>
    </footer>
  </>;
}
