const pages:Record<string,[string,string]>={
  connections:["My connections","No connected agents yet. Connecting needs the official runtime."],
  activity:["Activity","No activity yet. Events will appear once the runtime is connected."],
  docs:["Documentation","VitalX lists agents from a public network file. Running them needs the official browser runtime and your own model key."],
  about:["About VitalX","A hackathon project for the Open Agentic Web Challenge."]};
export default function Info({page}:{page:string}){
  const [title,text]=pages[page]??["Not built yet","This page isn't ready."];
  return <div className="card"><h1 className="mb-2 text-2xl font-bold">{title}</h1><p className="text-muted">{text}</p></div>;
}
