import { Link } from "react-router-dom";
import RuntimeStatus from "../components/RuntimeStatus";
const actions=[["/assistant","Talk to AI assistant"],["/agents","Discover agents"],["/network","View agent network"],["/settings","LLM settings"]];
export default function Dashboard(){
  return <div className="space-y-8">
    <div><h1 className="text-3xl font-bold">Welcome back</h1><p className="text-muted">Preview: nobody is signed in and no live data is connected.</p></div>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {["Connected agents","Active tasks","Completed tasks"].map(t=><div key={t} className="card"><p className="text-muted">{t}</p><b className="text-2xl">—</b></div>)}
      <div className="card"><p className="text-muted">Runtime</p><b><RuntimeStatus/></b></div>
    </div>
    <div className="flex flex-wrap gap-3">{actions.map(([to,t])=><Link key={to} to={to} className="btn">{t}</Link>)}</div>
    <section className="card"><h2 className="text-xl font-semibold">Recent activity</h2><p className="text-muted">Nothing yet. Events will show here once the runtime is connected.</p></section>
  </div>;
}
