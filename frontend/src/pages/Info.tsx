import type { ReactNode } from "react";
import { Link } from "react-router-dom";

const pages: Record<string, { title: string; body: ReactNode }> = {
  docs: {
    title: "Documentation",
    body: (
      <>
        <p>
          VitalX lists agents from a public network file (
          <code className="text-cyan">vitalx.network.json</code>, pointed to by{" "}
          <code className="text-cyan">agent-manifest.json</code>) and runs them with the
          official browser runtime in <code className="text-cyan">public/runtime/</code>.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <Link className="text-cyan" to="/agents">Explore agents</Link> — browse the network,
            search and filter by category.
          </li>
          <li>
            <Link className="text-cyan" to="/assistant">Command center</Link> — chat with the
            front assistant, which delegates to travel, research, shopping, finance, and
            productivity specialists. It runs on real model answers funded by the site through
            its own <code className="text-cyan">/api/llm</code> proxy — no signup or key needed to
            try it. You can instead add your own model key under ⚙ AI model settings, which
            upgrades you to that provider directly; a saved key never leaves this browser
            except to the provider you choose, and is never sent to the site's proxy. Two specialists also have real tools that run in this
            browser: the finance agent calculates itemised budgets exactly (totals,
            category subtotals, remaining vs budget), and the productivity agent turns a
            plan into a downloadable calendar file (.ics). Specialists can also consult
            built-in domain guides (Lagos trips, budgeting, study methods, laptop specs,
            simple science explanations) and remember preferences you state — currency,
            budget limits, schedule style — in this browser only, so later tasks fit you.
            Nothing is booked or bought — the tools only calculate, look up, remember,
            and generate files. With your permission, the travel agent can also ask a
            partner travel site (Trip Relay / Skyline Air) about flights — you approve
            that contact on a consent card first, and only dates, cities and budget
            range are shared.
          </li>
          <li>
            <Link className="text-cyan" to="/demo">Guided demo</Link> — a five-beat flagship
            walkthrough (Lagos trip end to end): grounded planning, exact budget maths, a
            consent-gated partner-network question, on-device memory, and a downloadable
            calendar file. Each beat loads its prompt into the chat for you.
          </li>
          <li>
            <Link className="text-cyan" to="/connections">My connections</Link> — review the
            agents in the network and your trust choices on this device.
          </li>
          <li>
            <Link className="text-cyan" to="/runtime">Runtime monitor</Link> and{" "}
            <Link className="text-cyan" to="/activity">Recent activity</Link> — follow what the
            agents actually did.
          </li>
        </ul>
        <p>
          Accounts are handled by the Django API (<code className="text-cyan">/api/signup</code>,{" "}
          <code className="text-cyan">/api/login</code>,{" "}
          <code className="text-cyan">/api/password-reset</code>). See the repo README for
          local development and deployment.
        </p>
      </>
    ),
  },
  about: {
    title: "About VitalX",
    body: (
      <>
        <p>
          VitalX is a hackathon project for the Open Agentic Web Challenge: one web, many
          agents. Instead of one mega-assistant, a front agent delegates each request to a
          specialist — trips, research, shopping comparisons, budgets, or task plans — and
          shows you what each agent did.
        </p>
        <p>
          Everything runs in your browser with your own model key, which means no agent here
          can claim to have booked, bought, or checked anything it hasn’t.
        </p>
      </>
    ),
  },
};

export default function Info({ page }: { page: string }) {
  const entry = pages[page];
  if (!entry)
    return (
      <div className="card space-y-3">
        <h1 className="text-2xl font-bold">Page not found</h1>
        <p className="text-muted">That page doesn’t exist.</p>
        <Link className="btn primary" to="/">
          Go home
        </Link>
      </div>
    );
  return (
    <div className="card space-y-3">
      <h1 className="mb-2 text-2xl font-bold">{entry.title}</h1>
      {entry.body}
    </div>
  );
}
