import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
export type Mode="login"|"signup"|"forgot"|"reset";
const titles:Record<Mode,string>={login:"Sign in",signup:"Create account",forgot:"Forgot password",reset:"Set new password"};
const field="w-full rounded-xl border border-white/15 bg-bg2 p-3";
export default function Auth({mode}:{mode:Mode}){
  const [show,setShow]=useState(false);
  const [msg,setMsg]=useState("");
  function submit(e:FormEvent){e.preventDefault();setMsg("Your details look valid, but accounts aren't connected yet. Nothing was sent.")}
  return <form onSubmit={submit} className="card mx-auto max-w-sm space-y-4">
    <h1 className="text-2xl font-bold">{titles[mode]}</h1>
    {mode!=="reset"&&<label className="block">Email<input type="email" required autoComplete="email" className={field}/></label>}
    {mode!=="forgot"&&<label className="block">Password
      <span className="flex gap-2"><input type={show?"text":"password"} required minLength={8} autoComplete={mode==="login"?"current-password":"new-password"} className={field}/>
      <button type="button" onClick={()=>setShow(!show)} aria-label={show?"Hide password":"Show password"}>{show?<EyeOff/>:<Eye/>}</button></span></label>}
    <button className="btn primary w-full">{titles[mode]}</button>
    {msg&&<p role="status" className="text-warn">{msg}</p>}
    <p className="flex flex-wrap gap-4 text-sm text-muted"><Link to="/login">Sign in</Link><Link to="/signup">Create account</Link><Link to="/forgot">Forgot password?</Link><Link to="/dashboard">Preview dashboard</Link></p>
  </form>;
}
