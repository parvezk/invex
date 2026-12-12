// Server-only. The Risk check request: the figures the server computes and the Claude request
// built from them. Shared by /api/risk and the evals, so both send the same thing.
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as z from "zod/v4";
import { EFFORTS, MODELS, pick } from "./models";

export type Holding = { symbol: string; name: string; type: string; assetClass: string; weightPct: number };

export const RISK_INSTRUCTIONS = `You look at an investor's portfolio and point out where its risk is concentrated.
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

export const RiskAnswer = z.object({
  headline: z.string(),
  summary: z.string(),
  findings: z.array(z.object({ title: z.string(), figure: z.string(), text: z.string() })),
});

// The figures Claude may cite, by id.
export function riskFigures(holdings: Holding[]) {
  const share = (key: "type" | "assetClass") =>
    Object.entries(
      holdings.reduce<Record<string, number>>((acc, h) => ({ ...acc, [h[key]]: (acc[h[key]] ?? 0) + h.weightPct }), {}),
    ).map(([name, pct]) => ({ id: `${key}:${name}`, label: `${name}, % of portfolio`, value: pct }));
  const top = [...holdings].sort((a, b) => b.weightPct - a.weightPct);
  return [
    { id: "largest", label: `Largest holding (${top[0].symbol}), % of portfolio`, value: top[0].weightPct },
    { id: "top3", label: `Three largest (${top.slice(0, 3).map((h) => h.symbol).join(", ")}), % of portfolio`, value: top.slice(0, 3).reduce((a, h) => a + h.weightPct, 0) },
    ...share("type"),
    ...share("assetClass"),
  ].map((f) => ({ ...f, value: `${f.value.toFixed(2)}%` }));
}

export function riskParams(holdings: Holding[], figures: ReturnType<typeof riskFigures>, model?: string, effort?: string) {
  return {
    model: pick(MODELS, model),
    max_tokens: 16000, // 4000 cut off a Fable 5.2 xhigh answer in the evals
    system: RISK_INSTRUCTIONS,
    messages: [
      {
        role: "user" as const,
        content: JSON.stringify({
          holdings: holdings.map(({ symbol, name, type, assetClass }) => ({ symbol, name, type, assetClass })),
          figures,
        }),
      },
    ],
    output_config: { effort: pick(EFFORTS, effort), format: betaZodOutputFormat(RiskAnswer) },
  };
}
