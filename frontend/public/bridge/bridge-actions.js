// The actions this site shares with other agent sites, through its action bridge.
// bridge/agent-manifest.json loads this module in the bridge frame, which has no
// VitalX page — the shared action is pure calculation, so it needs none.
// The local-only page actions in ../site-actions.js are NOT shared from here
// except the one re-declared below with availability "bridge".
import { calculateBudgetAction } from "../site-actions.js";

/**
 * Shares the budget calculator with any other agent site that runs VitalX's
 * network: it registers the page action's identical definition (same name,
 * description and schema, so the network's instructions fit both) as a bridge
 * read that any caller origin may use. The calculation is stateless and works
 * only on numbers the caller provides, so "*" leaks nothing.
 *
 * create_schedule is deliberately not shared: it writes a file download, and
 * writes are never shared with every caller.
 */
export function registerActions(actions) {
  actions.register({
    ...calculateBudgetAction,
    availability: "bridge",
    callerOrigins: ["*"],
  });
}
