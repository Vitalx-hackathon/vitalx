import { Link } from "react-router-dom";
const agents=["Travel","Research","Shopping","Finance","Productivity"];
const features=[["Agent discovery","Find agents published by other websites."],["Browser agent runtime","Run agent networks in your own browser."],["AI assistant","Hand a task to one assistant that can delegate it."],["You control connections","Approve what each agent can see and do."]];
const steps=["Discover AI agents","Connect to available agents","Delegate tasks","Monitor activity","Receive combined results"];
export default function Home(){
  return <div className="space-y-16">
    <section className="grid items-center gap-8 md:grid-cols-2">
      <div><h1 className="text-4xl font-bold leading-tight md:text-5xl">One Web. Many Agents. Infinite Possibilities.</h1>
        <p className="my-5 text-muted">Discover, connect and collaborate with intelligent AI agents across the web through one unified experience.</p>
        <div className="flex gap-3"><Link className="btn primary" to="/agents">Explore agents</Link><a className="btn" href="#how" onClick={e=>{e.preventDefault();document.getElementById("how")?.scrollIntoView({behavior:"smooth"})}}>See how it works</a></div></div>
      <figure><svg viewBox="0 0 360 360" className="mx-auto w-full max-w-sm" role="img" aria-label="Illustration of VitalX linked to five agents">
        {agents.map((a,i)=>{const t=i*1.2566-1.5708,x=180+130*Math.cos(t),y=180+130*Math.sin(t);return <g key={a}><line x1="180" y1="180" x2={x} y2={y} stroke="#00D4FF" strokeDasharray="4 8" opacity=".6"/><circle cx={x} cy={y} r="30" fill="#713CFF"/><text x={x} y={y+46} fill="#A8B5D1" fontSize="13" textAnchor="middle">{a}</text></g>})}
        <circle cx="180" cy="180" r="48" fill="#0866FF" className="motion-safe:animate-pulse"/><text x="180" y="188" fill="#fff" fontSize="24" fontWeight="700" textAnchor="middle">VX</text>
      </svg><figcaption className="text-center text-sm text-muted">Illustration, not live connections</figcaption></figure>
    </section>
    <section id="how"><h2 className="mb-4 text-2xl font-semibold">How VitalX works</h2><ol className="grid gap-3 md:grid-cols-5">{steps.map((s,i)=><li key={s} className="card"><b className="text-cyan">{i+1}</b><p>{s}</p></li>)}</ol></section>
    <section className="grid gap-4 sm:grid-cols-2">{features.map(([t,d])=><div key={t} className="card"><h3 className="font-semibold">{t}</h3><p className="text-muted">{d}</p></div>)}</section>
    <section><h2 className="mb-2 text-2xl font-semibold">Why VitalX?</h2><p className="text-muted">Agents built by different people can be found and used from one place, instead of staying locked inside separate platforms.</p></section>
  </div>;
}
