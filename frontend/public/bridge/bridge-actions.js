// The actions this site shares with other agent sites, through its action bridge.
// bridge/agent-manifest.json loads this module in the bridge frame, which has no
// VitalX page — the shared action is pure calculation, so it needs none.
// The local-only page actions in ../site-actions.js are NOT shared from here
// except the one re-declared below with availability "bridge".
import { calculateBudgetAction, consultGuideAction } from "../site-actions.js";

/**
 * Shares two stateless reads with any other agent site that runs VitalX's
 * network: the budget calculator and the domain guides. Both register the
 * page actions' identical definitions (same names, descriptions and schemas,
 * so the network's instructions fit both) as bridge reads that any caller
 * origin may use. Neither holds visitor data — the calculator works only on
 * numbers the caller provides, the guides are static reference text — so "*"
 * leaks nothing.
 *
 * create_schedule and the memory actions are deliberately not shared:
 * create_schedule writes a file download (writes are never shared with every
 * caller), and the memory actions read/write this visitor's private
 * preferences.
 */
export function registerActions(actions) {
  actions.register({
    ...calculateBudgetAction,
    availability: "bridge",
    callerOrigins: ["*"],
  });
  actions.register({
    ...consultGuideAction,
    availability: "bridge",
    callerOrigins: ["*"],
  });
}
