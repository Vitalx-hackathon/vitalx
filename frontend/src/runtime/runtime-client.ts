import type { RuntimeClient } from "../types/contracts";
// Placeholder until the official runtime is wired in. It never fakes success.
const missing = () => Promise.reject(new Error("The official browser runtime is not installed yet."));
export const runtime: RuntimeClient = { status:()=>"not_installed", loadNetwork:missing, send:missing, decide:()=>{}, subscribe:()=>()=>{} };
