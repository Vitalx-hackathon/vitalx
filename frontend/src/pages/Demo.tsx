import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Play } from "lucide-react";
import { isDemoMode, mountAssistant, sendViaMountedChat, unmountAssistant } from "../runtime/runtime-client";

interface Beat {
  title: string;
  prompt: string;
  watch: string;
  note: string;
}

const BEATS: Beat[] = [
  {
    title: "Ask for the Lagos trip",
    prompt: "Plan a three-day trip to Lagos under a budget",
    watch:
      "The coordinator delegates to travel, research, shopping, finance and productivity. Travel consults the built-in Lagos guide (every cost labelled an estimate) and finance asks for your itemised costs instead of inventing prices.",
    note: "Works in demo mode too — no key needed to see the delegation. Open the Runtime monitor in a second tab to watch each hop.",
  },
  {
    title: "Give the real numbers",
    prompt: "Here are my costs: flights ₦85,000, hotel for 3 nights ₦120,000, food ₦45,000, transport ₦30,000. My total budget is ₦300,000.",
    watch:
      "Finance totals everything with the calculator tool: ₦280,000 in total, ₦20,000 remaining of the ₦300,000 budget — exact, with category subtotals. No mental arithmetic by the model.",
    note: "Needs a real model key (⚙ AI model settings in the chat) so the agent extracts the items. In demo mode it honestly replies that itemised costs are still needed.",
  },
  {
    title: "Ask a partner site — with consent",
    prompt: "Ask the Trip Relay partner network what flights between Abuja and Lagos typically cost.",
    watch:
      "A consent card names the partner site and shows your exact request before anything is sent. Approve it and the partner's agents run in your browser on your key. Only the route and dates are shared — no names or personal details.",
    note: "If the partner site is unreachable the agent falls back to the Lagos guide estimates and says so plainly.",
  },
  {
    title: "Teach it your preferences",
    prompt: "Remember: my budget currency is NGN and I like to keep about ₦20,000 spare.",
    watch:
      "The finance agent saves that on this device only (watch for the memory tool receipt). Start a new planning task later and it recalls your currency and buffer automatically.",
    note: "Memory lives only in this browser's storage — clearing site data erases it. Nothing is uploaded.",
  },
  {
    title: "Turn the plan into a calendar file",
    prompt:
      "Create a calendar schedule for the Lagos trip: Day 1 travel and hotel check-in (2 hours), Day 2 Lekki Conservation Centre and beach (3 hours), Day 3 National Museum and departure (2 hours).",
    watch:
      "Productivity builds the schedule and downloads an .ics file you can import into Google, Apple or Outlook Calendar. A real artefact from the agent — not just text claiming one exists.",
    note: "Best with a real key so days and durations are extracted cleanly; demo mode shows the honest 'needs items' path instead of inventing events.",
  },
];

export default function Demo() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [demoMode, setDemoMode] = useState(false);
  const [asked, setAsked] = useState<Set<number>>(new Set());

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let alive = true;
    mountAssistant(host)
      .then(() => {
        if (!alive) return;
        setLoading(false);
        setDemoMode(isDemoMode());
      })
      .catch((e) => {
        if (!alive) return;
        setLoading(false);
        setError((e as Error).message);
      });
    return () => {
      alive = false;
      unmountAssistant(host);
    };
  }, []);

  const ask = (index: number, prompt: string) => {
    const host = hostRef.current;
    if (!host) return;
    sendViaMountedChat(host, prompt);
    setAsked((prev) => new Set(prev).add(index));
    host.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="glow text-4xl font-bold">Flagship demo: Lagos, end to end</h1>
        <p className="mt-2 max-w-3xl text-muted">
          A guided walkthrough of what VitalX actually does: one request becomes a delegated
          multi-agent task, grounded in built-in knowledge, totalled exactly by a tool, extended
          to a partner site only with your consent, remembered on this device, and finished as a
          real calendar file. Press <b className="text-cyan">Ask this</b> on each beat in order —
          or type your own variant. The full recording script is in{" "}
          <code className="text-cyan">docs/DEMO.md</code> in the repo.
        </p>
        {demoMode && (
          <p className="card mt-3 max-w-3xl text-sm">
            <b className="text-cyan">Demo mode:</b> no AI key saved, so replies are simulated and
            labelled. The delegation, tool calls, consent card and honest “needs items” receipts
            are all real runtime behaviour. Add a key under ⚙ AI model settings in the chat for
            exact numbers on beats 2–5, then continue.
          </p>
        )}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-5">
        <div className="space-y-3 lg:col-span-2">
          {BEATS.map((beat, i) => {
            const done = asked.has(i);
            return (
              <section key={beat.title} className={`card space-y-2 ${done ? "opacity-80" : ""}`}>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold">
                    <span className="text-cyan">{i + 1}.</span> {beat.title}
                  </h2>
                  {done ? (
                    <span className="flex items-center gap-1 text-sm text-cyan">
                      <Check size={16} /> asked
                    </span>
                  ) : (
                    <button className="btn primary" onClick={() => ask(i, beat.prompt)} disabled={loading}>
                      <Play size={14} /> Ask this
                    </button>
                  )}
                </div>
                <p className="rounded-lg bg-bg px-3 py-2 text-sm text-cyan">“{beat.prompt}”</p>
                <p className="text-sm">
                  <b>Watch for:</b> {beat.watch}
                </p>
                <p className="text-sm text-muted">{beat.note}</p>
              </section>
            );
          })}
          <p className="text-sm text-muted">
            Proof for every beat: the <Link className="text-cyan" to="/runtime">Runtime monitor</Link>{" "}
            shows each agent, tool call and receipt as it happens. Conformance and partner checks
            are reproducible from the repo README.
          </p>
        </div>

        <div className="lg:sticky lg:top-4 lg:col-span-3">
          <div ref={hostRef} className="card min-h-[560px] p-2" />
          {loading && <p className="mt-2 text-sm text-muted">Starting assistant…</p>}
          {error && <p className="mt-2 text-sm text-err">Assistant failed to load: {error}</p>}
        </div>
      </div>
    </div>
  );
}
