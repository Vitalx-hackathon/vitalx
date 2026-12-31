import { Bot, CheckSquare, Plane, Search, ShoppingBag, Wallet } from "lucide-react";
export const icons:Record<string,typeof Bot>={Travel:Plane,Research:Search,Shopping:ShoppingBag,Finance:Wallet,Productivity:CheckSquare};
const spots=[[50,10],[88,38],[74,84],[26,84],[12,38]];
export default function Network(){
  return <figure>
    <div className="relative mx-auto aspect-square w-full max-w-sm">
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">{spots.map(([x,y])=><line key={x+"-"+y} className="flow" x1="50" y1="50" x2={x} y2={y} stroke="#00d4ff" strokeWidth=".5"/>)}</svg>
      <div className="absolute left-1/2 top-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-gradient-to-br from-blue to-violet text-3xl font-bold shadow-[0_0_60px_#713cff]">VX</div>
      {Object.entries(icons).map(([name,Icon],i)=><div key={name} className="absolute -translate-x-1/2 -translate-y-1/2" style={{left:spots[i][0]+"%",top:spots[i][1]+"%"}}>
        <div className="float flex flex-col items-center text-xs text-muted" style={{animationDelay:-i+"s"}}><span className="rounded-2xl border border-cyan/50 bg-card p-3 text-cyan shadow-[0_0_24px_#00d4ff55]"><Icon size={22}/></span>{name}</div></div>)}
    </div>
    <figcaption className="text-center text-xs text-muted">Illustration, not live connections</figcaption>
  </figure>;
}
