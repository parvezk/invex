import { anthropicClient } from "@/lib/tracing";
import { riskFigures, riskParams, type Holding } from "@/lib/agent/risk";
import { panelsMessage, type Insights } from "@/lib/spine/insights";

// POST { holdings, model, effort } asks Claude for a risk check of the portfolio on screen.
// No web search: Claude reasons over figures the server computes, so every number shown is ours.
// Replies in the same JSON Lines shape as /api/spine, so the insights card shows it.
export async function POST(req: Request) {
  // Same gate as /api/view: only this app's own page may call the route.
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host")) return new Response("Forbidden", { status: 403 });
  const { holdings, model, effort }: { holdings: Holding[]; model?: string; effort?: string } = await req.json();

  const figures = riskFigures(holdings);
  const client = anthropicClient("Risk check");
  const message = await client.beta.messages.parse({
    ...riskParams(holdings, figures, model, effort),
    // If a safety check declines the request, the API retries it on another model instead of failing.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
  });
  if (message.stop_reason === "refusal" || !message.parsed_output) {
    return new Response("Claude did not answer", { status: 502 });
  }

  const answer = message.parsed_output;
  const insights: Insights = {
    headline: answer.headline,
    backdrop: answer.summary,
    backdropSources: [],
    drivers: [],
    movers: [],
    holdings: [],
    events: [],
    risks: answer.findings.slice(0, 4).map((f) => ({
      heading: f.title,
      // The figure is looked up here, so the number shown is the app's, not the model's.
      meta: figures.find((x) => x.id === f.figure)?.value,
      text: f.text,
      sources: [],
    })),
    note: `From the numbers on screen, by ${message.model}. No news or web search. For information only. Not investment advice.`,
  };

  const lines = [
    { version: "1.0", updateDataModel: { surfaceId: "dashboard", path: "/spine/digest", value: insights } },
    panelsMessage(insights),
    { version: "1.0", updateDataModel: { surfaceId: "dashboard", path: "/spine/state", value: "ready" } },
  ];
  return new Response(lines.map((l) => JSON.stringify(l)).join("\n") + "\n", { headers: { "Content-Type": "application/x-ndjson" } });
}
