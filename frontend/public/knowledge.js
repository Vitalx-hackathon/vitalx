// VitalX built-in domain knowledge ("training" the agents can consult).
//
// These guides are static reference text shipped with the site. Agents call
// consult_guide (site-actions.js) to ground their answers in them instead of
// inventing facts. Every cost figure is a rough estimate for planning only —
// the guides say so, and the action's receipt repeats it.

// Matching is deliberately simple keyword scoring: it works the same in demo
// mode (where the mock router fills only `request`) and with a real model.

const STOP = new Set([
  "a", "an", "the", "to", "of", "for", "me", "my", "please", "help", "make",
  "plan", "i", "want", "need", "how", "what", "is", "are", "and", "or", "in",
  "on", "with", "under", "budget", "three", "day", "days",
]);

function tokens(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/[\s-]+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
}

export const GUIDES = [
  {
    id: "lagos-trip-guide",
    title: "Lagos three-day trip guide (Nigeria)",
    tags: ["lagos", "trip", "travel", "itinerary", "nigeria", "visit", "tourism", "weekend"],
    body:
      "A practical 3-day Lagos skeleton (all costs are rough planning estimates in NGN, not checked prices):\n" +
      "- Where to stay: Victoria Island/Ikoyi for business (mid-range hotels often ₦60,000–₦150,000/night); Lekki/Ajah near beaches and resorts; Ikeja near the airport; Yaba/Surulere for budget+business.\n" +
      "- Getting around: ride-hailing (Bolt/Uber) is the default — often ₦3,000–₦15,000 per trip depending on traffic; allow ₦15,000–₦40,000/day. Peak traffic mornings and evenings: build buffer time.\n" +
      "- Day 1: arrive, settle in, easy evening (hotel area, local restaurant ₦5,000–₦15,000/meal mid-range).\n" +
      "- Day 2: Lekki Conservation Centre (canopy walk) or Nike Art Gallery, then a Lekki beach resort afternoon.\n" +
      "- Day 3: National Museum Onikan, Freedom Park or craft markets; keep the evening flexible for traffic.\n" +
      "- Money: cards work in hotels/malls; carry some cash for markets and transport. A mid-range 3-day trip excluding international flights often lands around ₦250,000–₦450,000 (estimate only — itemise and total with calculate_budget).",
  },
  {
    id: "nigeria-budgeting-guide",
    title: "Budgeting basics (Nigeria context)",
    tags: ["budgeting", "money", "savings", "save", "expenses", "naira", "finance", "envelope"],
    body:
      "A simple method agents can walk users through (general education, not financial advice):\n" +
      "- List income, then split spending into categories (housing, transport, food, data/airtime, savings…) — categories matter more than willpower.\n" +
      "- Adapt 50/30/20 to local reality: e.g. 50% essentials, 30% wants, 20% savings/debt; adjust percentages until the savings slice is real, not zero.\n" +
      "- Build an emergency buffer toward 3–6 months of essentials; keep it separate from daily spending.\n" +
      "- Give variable spending (food out, transport flex) a weekly cap; review actuals every Sunday.\n" +
      "- Because prices move, re-check category caps monthly and keep a small inflation buffer in big-ticket plans.\n" +
      "Always itemise amounts with the user and total them with calculate_budget — never estimate a user's own spending for them.",
  },
  {
    id: "study-schedule-guide",
    title: "Building a study schedule that sticks",
    tags: ["study", "schedule", "timetable", "exam", "revise", "revision", "learning", "school", "focus"],
    body:
      "How to build a weekly study plan (use create_schedule to turn it into a calendar file):\n" +
      "- Start from the goal: list subjects/topics and the exam or deadline date; work backwards.\n" +
      "- Use focused blocks: Pomodoro 25 minutes work + 5 minute break, or 50/10 for older students; 3–5 blocks per subject per week beats one marathon.\n" +
      "- Prefer active recall (close the book, write/say answers) over re-reading; spaced repetition: revisit at 1 day, 3 days, 7 days.\n" +
      "- Put the hardest subject in the sharpest time slot (often morning); leave a buffer/revision day before the exam.\n" +
      "- Keep sessions at the same time daily where possible — routine beats motivation.\n" +
      "Example 5-day rhythm: two subjects per day (2 blocks each) + one weekend block for weak topics and past questions.",
  },
  {
    id: "laptop-buying-guide",
    title: "Laptop buying checklist (specs decoder)",
    tags: ["laptop", "computer", "buy", "specs", "ram", "ssd", "processor", "device", "pc"],
    body:
      "What the specs actually mean when comparing laptops (price tiers are rough NGN estimates — check current listings before quoting):\n" +
      "- CPU: Apple M-series, Intel Core 5/7 or AMD Ryzen 5/7 (recent generations) handle office/study/code well; avoid very old generations.\n" +
      "- RAM: 8GB is the minimum for smooth multitasking; 16GB is comfortable for years.\n" +
      "- Storage: 256GB SSD minimum; 512GB if you store media/projects. HDD-only laptops feel slow.\n" +
      "- Screen/battery/weight matter daily: aim 1080p+, 6+ hours real battery, ≲1.8kg if carrying to lectures/work.\n" +
      "- Ports: enough USB-C/USB-A/HDMI for your gear; webcam quality for classes/calls.\n" +
      "- Rough tiers (estimates): ₦350,000–₦550,000 basic; ₦600,000–₦900,000 solid all-round; ₦1,000,000+ premium. Refurbished can save 30–40% — verify battery health and warranty.\n" +
      "Ask about use case (coding? design? office?) before recommending — specs follow the job.",
  },
  {
    id: "photosynthesis-guide",
    title: "Photosynthesis, explained simply",
    tags: ["photosynthesis", "plants", "leaf", "leaves", "sunlight", "oxygen", "science", "biology", "explain"],
    body:
      "A simple, accurate explanation agents can reuse in plain words:\n" +
      "- A plant is like a tiny kitchen in its leaves. Sunlight is the stove's heat — a green substance in leaves (chlorophyll) catches the light.\n" +
      "- The plant takes in water from the soil through its roots, and a gas from the air (carbon dioxide) through tiny leaf pores.\n" +
      "- Using the sunlight's energy, the plant cooks the water and gas into sugar — its food, which helps it grow.\n" +
      "- Oxygen is the leftover from cooking, released into the air — the oxygen we breathe partly comes from plants doing this.\n" +
      "One line version: plants use sunlight + water + air to make food (sugar) and release oxygen.",
  },
];

export function searchGuides(text, limit = 2) {
  const queryTokens = tokens(text);
  if (!queryTokens.length) return [];
  const scored = GUIDES.map((guide) => {
    let score = 0;
    const haystack = `${guide.title} ${guide.tags.join(" ")} ${guide.body}`.toLowerCase();
    for (const token of queryTokens) {
      if (guide.tags.includes(token)) score += 4;
      else if (guide.title.toLowerCase().includes(token)) score += 3;
      else if (haystack.includes(token)) score += 1;
    }
    return { ...guide, score };
  }).filter((g) => g.score >= 2); // a tag/title hit, or two body hits — one stray word is not a match
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

export function consultGuide(args) {
  const query = String(args.query || args.request || "");
  const hits = searchGuides(query);
  if (!hits.length) {
    return {
      status: "no_match",
      query,
      availableTopics: GUIDES.map((g) => g.title),
      message:
        "No built-in guide matched. Available topics: " +
        GUIDES.map((g) => g.title).join("; ") +
        ". Answer from general knowledge and label anything uncertain — do not invent specific prices or facts.",
    };
  }
  return {
    status: "found",
    query,
    guides: hits.map(({ id, title, body }) => ({ id, title, body })),
    message:
      "Guide text is built-in reference knowledge to ground your answer. Cost figures inside are rough planning estimates, " +
      "not checked live prices: present them as ranges, never as confirmed prices, and never claim anything was booked or bought.",
  };
}
