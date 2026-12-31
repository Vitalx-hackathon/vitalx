import { runtime } from "../runtime/runtime-client";
import type { RuntimeStatus as S } from "../types/contracts";
const text:Record<S,string>={not_installed:"Not installed",initializing:"Initializing",ready:"Ready",running:"Running",needs_config:"Waiting for configuration",config_error:"Configuration error",network_loading:"Network loading",network_unavailable:"Network unavailable",failed:"Execution failed"};
export default function RuntimeStatus(){return <span>{text[runtime.status()]}</span>}
