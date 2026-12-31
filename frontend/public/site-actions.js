// VitalX site actions — real tools the agents can call in the visitor's
// browser. Loaded by the official runtime via agent-manifest.json
// ("actions": { "module": "./site-actions.js", "agentTools": [...] }):
// loadActionModule imports this file on the site's own origin and calls
// registerActions({ register }) with the network scope pre-bound.
//
//   calculate_budget  (finance_agent)      — exact, deterministic totals
//   create_schedule   (productivity_agent) — builds + downloads an .ics
//
// Both schemas intentionally require a free-text "request" (the user's
// ask, as the model received it) alongside the structured fields: real
// models fill the structured fields, and the runtime's deterministic
// mock router (demo mode) can still call the tools with just the request,
// in which case the actions report what structured input they still need
// instead of inventing numbers or events.

import { consultGuide } from "./knowledge.js";

const MONEY_SYMBOLS = { NGN: "₦", USD: "$", GBP: "£", EUR: "€" };

function detectCurrency(args) {
  if (args.currency && MONEY_SYMBOLS[args.currency]) return args.currency;
  const text = String(args.request || "");
  if (/₦|NGN|naira/i.test(text)) return "NGN";
  if (/\$|USD|dollars?/i.test(text)) return "USD";
  if (/£|GBP|pounds?/i.test(text)) return "GBP";
  if (/€|EUR|euros?/i.test(text)) return "EUR";
  return "NGN"; // VitalX's home context when the visitor doesn't say
}

function formatMoney(cents, currency) {
  const value = cents / 100;
  return `${MONEY_SYMBOLS[currency] || currency} ${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

const toCents = (amount) => Math.round(Number(amount) * 100);

function parseBudgetFromText(text) {
  const match = String(text || "").match(
    /(?:under|budget(?:\s+of)?|max(?:imum)?|within)\s*(?:₦|NGN|USD|\$|£|€)?\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i
  );
  return match ? Number(match[1].replace(/,/g, "")) : null;
}

export function calculateBudget(args) {
  const currency = detectCurrency(args);
  const budgetAmount =
    typeof args.budget === "number" ? args.budget : parseBudgetFromText(args.request);
  const budgetCents = typeof budgetAmount === "number" && Number.isFinite(budgetAmount)
    ? toCents(budgetAmount)
    : null;

  if (!Array.isArray(args.items) || !args.items.length) {
    return {
      status: "needs_items",
      currency,
      budget: budgetCents === null ? null : budgetCents / 100,
      message:
        "No itemised amounts were provided, so no total can be calculated yet. " +
        "Ask the user for the individual costs (for example flights, hotel nights, food, transport), " +
        "then call calculate_budget again with items:[{label, amount, category}]. " +
        "Do not estimate or invent amounts yourself.",
    };
  }

  const items = args.items.map((item) => ({
    label: String(item.label),
    category: String(item.category || "Other"),
    cents: toCents(item.amount),
  }));
  const totalCents = items.reduce((sum, i) => sum + i.cents, 0);

  const byCategory = new Map();
  for (const item of items) byCategory.set(item.category, (byCategory.get(item.category) || 0) + item.cents);
  const categories = [...byCategory.entries()]
    .map(([category, cents]) => ({
      category,
      total: cents / 100,
      sharePercent: totalCents ? Math.round((cents / totalCents) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.total - a.total);

  const largestItem = items.reduce((a, b) => (b.cents > a.cents ? b : a), items[0]);

  const result = {
    status: "calculated",
    title: args.title || "Budget",
    currency,
    itemCount: items.length,
    total: totalCents / 100,
    totalFormatted: formatMoney(totalCents, currency),
    categories,
    largestItem: {
      label: largestItem.label,
      category: largestItem.category,
      amount: largestItem.cents / 100,
      amountFormatted: formatMoney(largestItem.cents, currency),
    },
    budget: budgetCents === null ? null : budgetCents / 100,
    budgetFormatted: budgetCents === null ? null : formatMoney(budgetCents, currency),
    remaining: budgetCents === null ? null : (budgetCents - totalCents) / 100,
    remainingFormatted: budgetCents === null ? null : formatMoney(Math.abs(budgetCents - totalCents), currency),
    overBudget: budgetCents === null ? null : totalCents > budgetCents,
  };
  result.summary =
    `${result.title}: ${result.totalFormatted} across ${items.length} item(s). ` +
    `Largest category: ${categories[0].category} (${formatMoney(byCategory.get(categories[0].category), currency)}). ` +
    (budgetCents === null
      ? "No overall budget was given."
      : result.overBudget
        ? `That is ${result.remainingFormatted} over the ${result.budgetFormatted} budget.`
        : `${result.remainingFormatted} remains of the ${result.budgetFormatted} budget.`);
  return result;
}

// --- schedule (.ics) ---------------------------------------------------------

function parseDateParts(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
  if (!m) return null;
  return { y: Number(m[1]), mo: Number(m[2]) - 1, d: Number(m[3]) };
}

function todayParts() {
  const now = new Date();
  return { y: now.getFullYear(), mo: now.getMonth(), d: now.getDate() };
}

const pad2 = (n) => String(n).padStart(2, "0");

function formatIcsDateTime(date) {
  return (
    `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}` +
    `T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`
  );
}

function icsEscape(text) {
  return String(text)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function parseStartTime(value) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value || ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

function slugify(text) {
  return (
    String(text || "schedule")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "schedule"
  );
}

function downloadIcs(fileName, ics) {
  if (typeof document === "undefined") return false;
  try {
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

export function buildSchedule(args) {
  if (!Array.isArray(args.items) || !args.items.length) {
    return {
      status: "needs_items",
      message:
        "No schedule items were provided, so no calendar file can be created yet. " +
        "Ask the user what the tasks/activities are, on which days, and for how long, " +
        "then call create_schedule again with items:[{title, day, duration_minutes, start_time?}]. " +
        "Do not invent events or claim a file was created.",
    };
  }

  const title = String(args.title || (args.request || "VitalX schedule").toString().slice(0, 60));
  const base = parseDateParts(args.start_date) || todayParts();
  const baseMs = Date.UTC(base.y, base.mo, base.d);
  const cursorByDay = new Map();
  const uidStamp = Date.now().toString(36);

  const events = args.items.map((item, index) => {
    const day = Math.max(1, Math.min(31, Number(item.day) || 1));
    const duration = Math.max(1, Math.min(1440, Number(item.duration_minutes) || 60));
    const explicitStart = parseStartTime(item.start_time);
    const cursor = cursorByDay.get(day) ?? 9 * 60; // default sequencing from 09:00
    const startMin = explicitStart ?? cursor;
    cursorByDay.set(day, Math.max(cursor, startMin + duration));
    const start = new Date(baseMs + (day - 1) * 86400000 + startMin * 60000);
    const end = new Date(start.getTime() + duration * 60000);
    return {
      title: String(item.title),
      notes: item.notes ? String(item.notes) : "",
      start,
      end,
      uid: `${slugify(item.title)}-${uidStamp}-${index}@vitalx.local`,
    };
  });

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//VitalX//Schedule//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsEscape(title)}`,
  ];
  for (const ev of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${ev.uid}`,
      `DTSTAMP:${formatIcsDateTime(new Date())}`,
      `DTSTART:${formatIcsDateTime(ev.start)}`,
      `DTEND:${formatIcsDateTime(ev.end)}`,
      `SUMMARY:${icsEscape(ev.title)}`
    );
    if (ev.notes) lines.push(`DESCRIPTION:${icsEscape(ev.notes)}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  const ics = lines.join("\r\n") + "\r\n";

  const fileName = `${slugify(title)}.ics`;
  const downloaded = downloadIcs(fileName, ics);
  const first = events[0];
  return {
    status: "created",
    title,
    fileName,
    downloaded,
    eventCount: events.length,
    startsOn: first.start.toISOString().slice(0, 10),
    firstEvent: { title: first.title, startsAt: first.start.toISOString(), endsAt: first.end.toISOString() },
    icsPreview: ics.slice(0, 1200),
    message: downloaded
      ? `Created and downloaded ${fileName} with ${events.length} event(s) starting ${first.start.toISOString().slice(0, 10)}. The user can import it into Google Calendar, Apple Calendar, or Outlook.`
      : `Generated ${fileName} with ${events.length} event(s) (download is unavailable in this environment).`,
  };
}

// --- registration ------------------------------------------------------------

const budgetItemSchema = {
  type: "object",
  additionalProperties: false,
  required: ["label", "amount"],
  properties: {
    label: { type: "string", minLength: 1, maxLength: 120 },
    amount: { type: "number", minimum: 0 },
    category: { type: "string", minLength: 1, maxLength: 60 },
  },
};

const scheduleItemSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title"],
  properties: {
    title: { type: "string", minLength: 1, maxLength: 160 },
    day: { type: "integer", minimum: 1, maximum: 31 },
    duration_minutes: { type: "integer", minimum: 1, maximum: 1440 },
    start_time: { type: "string", minLength: 5, maxLength: 5 },
    notes: { type: "string", maxLength: 500 },
  },
};

// Exported so bridge/bridge-actions.js can share the identical definition
// (name, description, schema) with other agent sites — one source of truth.
export const calculateBudgetAction = {
  name: "calculate_budget",
  description:
    "Calculate an itemised budget exactly (totals, per-category subtotals, largest category, remaining vs budget). Prefer providing items:[{label, amount, category}] extracted from the conversation; request is the user's ask as fallback context. Use this for every budget total — never do the arithmetic yourself or invent amounts.",
  effect: "read",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["request"],
    properties: {
      request: { type: "string", minLength: 1, maxLength: 2000 },
      title: { type: "string", minLength: 1, maxLength: 120 },
      currency: { type: "string", enum: ["NGN", "USD", "GBP", "EUR"] },
      budget: { type: "number", minimum: 0 },
      items: { type: "array", minItems: 1, maxItems: 50, items: budgetItemSchema },
    },
  },
  execute: (args) => calculateBudget(args),
};

// --- agent memory (preferences saved on this device only) --------------------

const MEMORY_KEY = "vitalx-agent-memory-v1";
const MEMORY_MAX_KEYS = 50;
let memoryFallback = null; // used where localStorage is unavailable (tests, headless)

function loadMemory() {
  try {
    const raw = globalThis.localStorage?.getItem(MEMORY_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* fall through to in-memory copy */ }
  return memoryFallback || {};
}

function saveMemory(mem) {
  memoryFallback = mem;
  try { globalThis.localStorage?.setItem(MEMORY_KEY, JSON.stringify(mem)); } catch { /* in-memory only */ }
}

export function clearAgentMemory() {
  memoryFallback = {};
  try { globalThis.localStorage?.removeItem(MEMORY_KEY); } catch { /* in-memory only */ }
}

function normalizeMemoryKey(value) {
  return String(value || "")
    .trim().toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function rememberPreference(args) {
  const key = normalizeMemoryKey(args.key);
  const value = String(args.value || "").trim().slice(0, 500);
  if (!key || !value) {
    return {
      status: "needs_key_value",
      message:
        "Nothing was remembered. Call remember_preference again with key (short name like 'budget_currency') " +
        "and value (like 'NGN') taken from what the user actually stated. Never invent a preference.",
    };
  }
  const mem = loadMemory();
  if (!mem[key] && Object.keys(mem).length >= MEMORY_MAX_KEYS) {
    return {
      status: "memory_full",
      message: `This device already holds ${MEMORY_MAX_KEYS} preferences, so '${key}' was not saved. Mention this if it matters.`,
    };
  }
  mem[key] = { value, updatedAt: new Date().toISOString() };
  saveMemory(mem);
  return {
    status: "remembered",
    key,
    value,
    totalRemembered: Object.keys(mem).length,
    message: `Remembered ${key} = ${value} on this device. Future tasks on this browser can recall it with recall_preferences.`,
  };
}

export function recallPreferences(args) {
  const mem = loadMemory();
  const wanted = normalizeMemoryKey(args.key);
  if (wanted) {
    const hit = mem[wanted];
    return hit
      ? { status: "found", preferences: { [wanted]: hit.value }, message: `Saved preference ${wanted}: ${hit.value}.` }
      : { status: "none", preferences: {}, message: `No preference saved yet for '${wanted}' on this device. Do not assume one — ask the user if it matters.` };
  }
  const preferences = Object.fromEntries(Object.entries(mem).map(([k, v]) => [k, v.value]));
  const count = Object.keys(preferences).length;
  return count
    ? { status: "found", preferences, count, message: `Saved preferences on this device: ${Object.keys(preferences).join(", ")}. Use them; update with remember_preference when the user states something new.` }
    : { status: "none", preferences: {}, message: "No preferences remembered yet on this device. As the user states preferences (currency, budget limits, schedule style), save them with remember_preference; never invent them." };
}

// Exported so bridge/bridge-actions.js can share consult_guide identically.
export const consultGuideAction = {
  name: "consult_guide",
  description:
    "Consult VitalX's built-in domain guides (Lagos trips, budgeting in Nigeria, study schedules, laptop buying, photosynthesis explained simply) before advising on those topics, so answers are grounded instead of invented. Provide query with topic keywords; request is the user's ask as fallback. Returned cost figures are rough estimates — present them as ranges, never as checked prices.",
  effect: "read",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["request"],
    properties: {
      request: { type: "string", minLength: 1, maxLength: 2000 },
      query: { type: "string", minLength: 1, maxLength: 500 },
    },
  },
  execute: (args) => consultGuide(args),
};

export const rememberPreferenceAction = {
  name: "remember_preference",
  description:
    "Save a user preference on this device (browser storage only) so future tasks can use it: e.g. key 'budget_currency' value 'NGN', key 'spare_buffer' value '₦20000', key 'study_session_minutes' value '50'. Only save preferences the user actually stated — never invent values.",
  effect: "write",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["request", "key", "value"],
    properties: {
      request: { type: "string", minLength: 1, maxLength: 2000 },
      key: { type: "string", minLength: 1, maxLength: 60 },
      value: { type: "string", minLength: 1, maxLength: 500 },
    },
  },
  execute: (args) => rememberPreference(args),
};

export const recallPreferencesAction = {
  name: "recall_preferences",
  description:
    "Recall preferences previously saved on this device (currency, budget habits, schedule style). Optionally pass key to recall one preference. Call at the start of budgeting/planning tasks so advice fits this user. Returns an honest 'none' when nothing is saved yet.",
  effect: "read",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["request"],
    properties: {
      request: { type: "string", minLength: 1, maxLength: 2000 },
      key: { type: "string", minLength: 1, maxLength: 60 },
    },
  },
  execute: (args) => recallPreferences(args),
};

export function registerActions(actions) {
  actions.register(calculateBudgetAction);

  actions.register({
    name: "create_schedule",
    description:
      "Create a calendar schedule and download it as an .ics file the user can import into Google/Apple/Outlook calendar. Provide title, start_date (YYYY-MM-DD) and items:[{title, day, duration_minutes, start_time?}] extracted from the conversation (day is a 1-based offset from start_date; items without start_time are sequenced from 09:00). request is the user's ask as fallback context. Never invent events the user did not ask for.",
    effect: "write",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["request"],
      properties: {
        request: { type: "string", minLength: 1, maxLength: 2000 },
        title: { type: "string", minLength: 1, maxLength: 120 },
        start_date: { type: "string", format: "date" },
        items: { type: "array", minItems: 1, maxItems: 50, items: scheduleItemSchema },
      },
    },
    execute: (args) => buildSchedule(args),
  });

  actions.register(consultGuideAction);
  actions.register(rememberPreferenceAction);
  actions.register(recallPreferencesAction);
}
