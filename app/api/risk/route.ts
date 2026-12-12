import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as z from "zod/v4";
import { EFFORTS, MODELS, pick } from "@/lib/agent/models";
import { panelsMessage, type Insights } from "@/lib/spine/insights";

type Holding = { symbol: string; name: string; type: string; assetClass: string; weightPct: number };

const INSTRUCTIONS = `You look at an investor's portfolio and point out where its risk is concentrated.
You get the holdings and a list of figures the app has already worked out. Use only those.

Write at most 4 findings, most important first: concentration in a few holdings, overlap between
holdings (a fund that already owns a stock that is also held on its own), and the split between
stocks, bonds, cash and crypto. Each finding names the one figure it rests on by its id, or ""
when none fits (overlap usually has none).

Rules:
- Describe, never advise: no buy, sell, trim or rebalance, and no forecasts.
- Every number you write must appear in the figures exactly as given. Never estimate one,
  for example how much of a fund a stock makes up.
- Plain words for someone who does not work in finance. headline: one sentence, 20 words or
  fewer. summary: 60 words or fewer. Each finding's text: 35 words or fewer.`;

const Answer = z.object({
  headline: z.string(),
  summary: z.string(),
  findings: z.array(z.object({ title: z.string(), figure: z.string(), text: z.string() })),
});

// POST { holdings, model, effort } asks Claude for a risk check of the portfolio on screen.
// No web search: Claude reasons over figures the server computes, so every number shown is ours.
// Replies in the same JSON Lines shape as /api/spine, so the insights card shows it.
export async function POST(req: Request) {
  // Same gate as /api/view: only this app's own page may call the route.
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host")) return new Response("Forbidden", { status: 403 });
  const { holdings, model, effort }: { holdings: Holding[]; model?: string; effort?: string } = await req.json();

  // The figures Claude may cite, by id.
  const share = (key: "type" | "assetClass") =>
    Object.entries(
      holdings.reduce<Record<string, number>>((acc, h) => ({ ...acc, [h[key]]: (acc[h[key]] ?? 0) + h.weightPct }), {}),
    ).map(([name, pct]) => ({ id: `${key}:${name}`, label: `${name}, % of portfolio`, value: pct }));
  const top = [...holdings].sort((a, b) => b.weightPct - a.weightPct);
  const figures = [
    { id: "largest", label: `Largest holding (${top[0].symbol}), % of portfolio`, value: top[0].weightPct },
    { id: "top3", label: `Three largest (${top.slice(0, 3).map((h) => h.symbol).join(", ")}), % of portfolio`, value: top.slice(0, 3).reduce((a, h) => a + h.weightPct, 0) },
    ...share("type"),
    ...share("assetClass"),
  ].map((f) => ({ ...f, value: `${f.value.toFixed(2)}%` }));

  const client = new Anthropic();
  const message = await client.beta.messages.parse({
    model: pick(MODELS, model),
    max_tokens: 4000,
    system: INSTRUCTIONS,
    messages: [
      {
        role: "user",
        content: JSON.stringify({
          holdings: holdings.map(({ symbol, name, type, assetClass }) => ({ symbol, name, type, assetClass })),
          figures,
        }),
      },
    ],
    output_config: { effort: pick(EFFORTS, effort), format: betaZodOutputFormat(Answer) },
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
