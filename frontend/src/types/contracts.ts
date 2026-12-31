// Team contracts between the React shell and the browser runtime adapter
// (src/runtime/runtime-client.ts). The adapter is backed by the official
// runtime in public/runtime/ (Engine + TraceBus + BYOK storage).
export type RuntimeStatus = "not_installed"|"initializing"|"ready"|"running"|"needs_config"|"config_error"|"network_loading"|"network_unavailable"|"failed";
export type Effect = "read"|"write"|"irreversible";
export interface Agent { name:string; description:string; origin:string; capabilities:string[] }
export interface ExecutionEvent { id:string; taskId:string; at:string; agent:string; stage:"discovering"|"awaiting_approval"|"connecting"|"processing"|"completed"|"failed"; detail?:string; approval?:ApprovalRequest }
export interface ApprovalRequest { id:string; requester:string; origin:string; data:string[]; reason:string; action:string; effect:Effect }
export interface AppError { code:string; message:string; retryable:boolean }
export interface RuntimeClient {
  status():RuntimeStatus;
  /** Current status, as an external-store snapshot for useSyncExternalStore. */
  onStatusChange(listener:()=>void):()=>void;
  /** Pending cross-network consent request, if the headless adapter is waiting on one. */
  pendingApproval():ApprovalRequest|null;
  loadNetwork(url:string):Promise<Agent[]>;
  send(message:string):Promise<string>;
  decide(approvalId:string,approved:boolean):void;
  subscribe(listener:(e:ExecutionEvent)=>void):()=>void;
}
