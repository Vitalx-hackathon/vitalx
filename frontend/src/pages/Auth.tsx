import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
export type Mode="login"|"signup"|"forgot"|"reset";
const field="w-full rounded-xl border border-white/15 bg-bg2 p-3";
export default function Auth({mode}:{mode:Mode}){
  const [show,setShow]=useState(false),[busy,setBusy]=useState(false),[msg,setMsg]=useState("");
  const go=useNavigate();
  if(mode==="forgot"||mode==="reset")return <p className="card">Password reset isn't available yet. <Link className="text-cyan" to="/login">Back to sign in</Link></p>;
  const title=mode==="login"?"Sign in":"Create account";
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setMsg("");
    try{
      const body=JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)));
      const r=await fetch("/api/"+mode,{method:"POST",headers:{"Content-Type":"application/json"},body});
      const data=await r.json();
      if(!r.ok)throw new Error(data.error??data.detail);
      sessionStorage.setItem("token",data.token);go("/dashboard");
    }catch(err){setMsg(err instanceof SyntaxError?"The server isn't reachable. Start Django and try again.":(err as Error).message)}
    setBusy(false);
  }
  return <form onSubmit={submit} className="card mx-auto max-w-sm space-y-4">
    <h1 className="text-2xl font-bold">{title}</h1>
    <label className="block">Email<input name="email" type="email" required className={field}/></label>
    <label className="block">Password<input name="password" type={show?"text":"password"} required minLength={8} className={field}/></label>
    <label className="flex gap-2 text-sm"><input type="checkbox" checked={show} onChange={()=>setShow(!show)}/>Show password</label>
    <button disabled={busy} className="btn primary w-full">{busy?"Please wait…":title}</button>
    {msg&&<p role="alert" className="text-err">{msg}</p>}
    <p className="flex gap-4 text-sm text-muted"><Link to="/login">Sign in</Link><Link to="/signup">Create account</Link></p>
  </form>;
}
