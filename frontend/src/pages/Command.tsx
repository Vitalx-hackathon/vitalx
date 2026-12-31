import { useEffect } from "react";
import RuntimeStatus from "../components/RuntimeStatus";
export function Command(){
  useEffect(()=>{window.location.assign("./assistant.html")},[]);
  return <a className="btn primary" href="./assistant.html">Open the assistant</a>;
}
export function Runtime(){
  return <div className="space-y-4"><h1 className="glow text-4xl font-bold">Runtime monitor</h1>
    <div className="card"><p className="text-muted">Status</p><b className="text-2xl text-warn"><RuntimeStatus/></b></div>
    <div className="card"><h2 className="text-xl font-semibold">Executions and logs</h2><p className="text-muted">None yet. They will appear after the official runtime is connected.</p></div></div>;
}
