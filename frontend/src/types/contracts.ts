// Proposed team contracts. Agree these before building against them.
export type RuntimeStatus = "not_installed"|"initializing"|"ready"|"running"|"needs_config"|"config_error"|"network_loading"|"network_unavailable"|"failed";
export type Effect = "read"|"write"|"irreversible";
export interface Agent { name:string; description:string; origin:string; capabilities:string[] }
export interface ExecutionEvent { id:string; taskId:string; at:string; agent:string; stage:"discovering"|"awaiting_approval"|"connecting"|"processing"|"completed"|"failed"; detail?:string }
export interface ApprovalRequest { id:string; requester:string; origin:string; data:string[]; reason:string; action:string; effect:Effect }
export interface AppError { code:string; message:string; retryable:boolean }
export interface RuntimeClient {
  status():RuntimeStatus;
  loadNetwork(url:string):Promise<Agent[]>;
  send(message:string):Promise<string>;
  decide(approvalId:string,approved:boolean):void;
  subscribe(listener:(e:ExecutionEvent)=>void):()=>void;
}
