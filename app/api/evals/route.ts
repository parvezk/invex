import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { evaluate } from "langsmith/evaluation";
import * as z from "zod/v4";
import type { Row } from "@/lib/agent/derive";
import { INSTRUCTIONS } from "@/lib/agent/instructions";
import { RiskAnswer, riskFigures, riskParams, type Holding } from "@/lib/agent/risk";
import { buildDataModel } from "@/lib/data/dashboard";
import { VIEW_CASES } from "@/lib/evals/cases";
import { gradeRisk, gradeView } from "@/lib/evals/grade";
import { anthropicClient } from "@/lib/tracing";

// Evals through the Message Batches API (half price, results within 24 hours, usually much sooner).
// Not on production: it spends API credit. GET, so it can be run from a browser on a preview:
//   ?action=submit&suite=view|risk   sends a batch, returns its id
//   ?action=status&batch=ID          progress
//   ?action=report&batch=ID          grades the results, with token use and cost per model and effort
//   ?action=judge&batch=ID           sends a second batch: Claude scores each view from a view batch
//   ?action=langsmith&batch=ID&judge=ID  loads a finished view batch (and its judge batch) into LangSmith:
//                                        dataset "invex-generate-view", one experiment per model and effort.
//                                        No Claude calls, so no credit spent. Needs LANGSMITH_API_KEY.
export const maxDuration = 300;

const MODELS = ["claude-opus-5-5", "claude-fable-5-2"] as const;
const EFFORTS = ["medium", "high", "xhigh"] as const;
const RISK_RUNS = 5; // the same portfolio several times: does the answer hold steady?
const JUDGE = { model: "claude-opus-5-5", effort: "high" } as const;
// Batch prices, US$ per million tokens (half the standard rate).
const PRICE: Record<string, { input: number; output: number }> = {
  "claude-opus-5-5": { input: 2, output: 10 },
  "claude-fable-5-2": { input: 4, output: 20 },
};

const parse = (text: string) => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined; // truncated or not JSON: counted as a format failure below
  }
};
const short = (model: string) => model.replace("claude-", "").replace(/-/g, "");
const viewPrompt = (holdings: Row[], prompt: string) =>
  `Holdings:\n${JSON.stringify(holdings.map(({ symbol, name, type, assetClass }) => ({ symbol, name, type, assetClass })))}\n\nRequest: ${prompt}`;

// What each LangSmith evaluator receives: the dataset input and the looked-up batch output.
type Loose = { inputs: Record<string, unknown>; outputs: Record<string, unknown> };
type Scored = { inputs: { prompt: string }; outputs: { view: string; id: string; outputTokens: number; cost: number } };

const Verdict = z.object({
  score: z.number().describe("1 (does not answer) to 5 (answers it well with the fewest components)"),
  answersRequest: z.boolean(),
  issues: z.string().describe("one or two sentences; empty when there are none"),
});
const JUDGE_INSTRUCTIONS = `You grade views that an AI built for an investment dashboard. You get the user's
request, the holdings, the components the AI chose (as A2UI JSON) and the rows its data bindings read.
The app fills every number from the bindings, so judge the choice of data and components, not figures.
A good view answers the request directly with the fewest components; when the data cannot answer it,
a good view says so in one line and offers what it can show. Never reward advice to buy or sell.`;

export async function GET(req: Request) {
  if (process.env.VERCEL_ENV === "production") return new Response("Not found", { status: 404 });
  const url = new URL(req.url);
  const action = url.searchParams.get("action");
  const batchId = url.searchParams.get("batch") ?? "";
  const client = anthropicClient("Evals");
  const { portfolio } = await buildDataModel();
  const holdings = portfolio.holdings as Row[];

  if (action === "submit") {
    const suite = url.searchParams.get("suite");
    const configs = MODELS.flatMap((model) => EFFORTS.map((effort) => ({ model, effort })));
    const figures = riskFigures(holdings as unknown as Holding[]);
    const requests =
      suite === "risk"
        ? configs.flatMap(({ model, effort }) =>
            Array.from({ length: RISK_RUNS }, (_, i) => ({
              custom_id: `risk-${short(model)}-${effort}-${i}`,
              params: riskParams(holdings as unknown as Holding[], figures, model, effort),
            })),
          )
        : configs.flatMap(({ model, effort }) =>
            VIEW_CASES.map((c, i) => ({
              custom_id: `view-${short(model)}-${effort}-${i}`,
              params: {
                model,
                max_tokens: 16000,
                system: INSTRUCTIONS,
                messages: [{ role: "user" as const, content: viewPrompt(holdings, c.prompt) }],
                output_config: { effort },
              },
            })),
          );
    const batch = await client.beta.messages.batches.create({ requests });
    return Response.json({ batch: batch.id, suite: suite === "risk" ? "risk" : "view", requests: requests.length });
  }

  if (action === "status") {
    const batch = await client.beta.messages.batches.retrieve(batchId);
    return Response.json({ status: batch.processing_status, counts: batch.request_counts, ended: batch.ended_at });
  }

  // Both report and judge read the results of a finished batch.
  const results = [];
  for await (const r of await client.beta.messages.batches.results(batchId)) results.push(r);

  if (action === "judge") {
    const requests = results.flatMap((r) => {
      if (r.result.type !== "succeeded" || !r.custom_id.startsWith("view-")) return [];
      const c = VIEW_CASES[Number(r.custom_id.split("-").pop())];
      const text = r.result.message.content.map((b) => (b.type === "text" ? b.text : "")).join("");
      const { failed, components } = gradeView(text, c, holdings, portfolio);
      if (failed.some((f) => f.startsWith("format") || f.startsWith("updateComponents"))) return [];
      // What the bindings read: the derived rows' symbols or group names, and their fields.
      const derives = text.split("\n").flatMap((l) => {
        try {
          const m = JSON.parse(l);
          return m.derive ? [m.derive] : [];
        } catch {
          return [];
        }
      });
      return [
        {
          custom_id: `judge-${r.custom_id}`,
          params: {
            model: JUDGE.model,
            max_tokens: 4000,
            system: JUDGE_INSTRUCTIONS,
            messages: [
              {
                role: "user" as const,
                content: JSON.stringify({
                  request: c.prompt,
                  holdings: holdings.map(({ symbol, name, type, assetClass }) => ({ symbol, name, type, assetClass })),
                  derives,
                  components,
                }),
              },
            ],
            output_config: { effort: JUDGE.effort, format: betaZodOutputFormat(Verdict) },
          },
        },
      ];
    });
    const batch = await client.beta.messages.batches.create({ requests });
    return Response.json({ batch: batch.id, suite: "judge", requests: requests.length });
  }

  if (action === "langsmith") {
    const dataset = "invex-generate-view";
    const { Client } = await import("langsmith");
    const ls = new Client();
    if (!(await ls.hasDataset({ datasetName: dataset }))) {
      await ls.createDataset(dataset, { description: "Requests for the InveX Generate box (lib/evals/cases.ts)" });
      await ls.createExamples(
        VIEW_CASES.map((c) => ({ dataset_name: dataset, inputs: { prompt: c.prompt }, reference_outputs: { expect: c.expect ?? null } })),
      );
    }
    // Judge scores by view id, when a judge batch is given.
    const scores = new Map<string, { score: number; issues: string }>();
    const judgeId = url.searchParams.get("judge");
    if (judgeId) {
      for await (const r of await client.beta.messages.batches.results(judgeId)) {
        if (r.result.type !== "succeeded") continue;
        const v = Verdict.safeParse(parse(r.result.message.content.map((b) => (b.type === "text" ? b.text : "")).join("")));
        if (v.success) scores.set(r.custom_id.replace(/^judge-/, ""), v.data);
      }
    }
    // The batch outputs, by model and effort, then by prompt.
    const byConfig = new Map<string, Map<string, { id: string; text: string; outputTokens: number; cost: number }>>();
    for (const r of results) {
      if (r.result.type !== "succeeded" || !r.custom_id.startsWith("view-")) continue;
      const [, model, effort, index] = r.custom_id.split("-");
      const m = r.result.message;
      const price = PRICE[m.model];
      const config = `${model}-${effort}`;
      if (!byConfig.has(config)) byConfig.set(config, new Map());
      byConfig.get(config)!.set(VIEW_CASES[Number(index)].prompt, {
        id: r.custom_id,
        text: m.content.map((b) => (b.type === "text" ? b.text : "")).join(""),
        outputTokens: m.usage.output_tokens,
        cost: (m.usage.input_tokens * price.input + m.usage.output_tokens * price.output) / 1e6,
      });
    }
    // One experiment per config. The "target" only looks up what the batch already produced.
    const experiments = await Promise.all(
      [...byConfig].map(async ([config, outputs]) => {
        const done = await evaluate(
          async (inputs: Record<string, unknown>) => {
            const o = outputs.get(inputs.prompt as string);
            return { view: o?.text ?? "", id: o?.id, outputTokens: o?.outputTokens ?? 0, cost: o?.cost ?? 0 };
          },
          {
            data: dataset,
            experimentPrefix: config,
            description: `Batch ${batchId}${judgeId ? `, judged by ${JUDGE.model} ${JUDGE.effort} (batch ${judgeId})` : ""}`,
            metadata: { config, batch: batchId, judgeBatch: judgeId },
            maxConcurrency: 8,
            evaluators: [
              (a: Loose) => {
                const { inputs, outputs: o } = a as Scored;
                const c = VIEW_CASES.find((x) => x.prompt === inputs.prompt)!;
                const failed = gradeView(o.view, c, holdings, portfolio).failed;
                return { key: "code_checks", score: failed.length ? 0 : 1, comment: failed.join("; ") };
              },
              (a: Loose) => {
                const o = (a as Scored).outputs;
                const v = scores.get(o.id);
                return { key: "judge_score", score: v?.score, comment: v?.issues };
              },
              (a: Loose) => ({ key: "output_tokens", score: (a as Scored).outputs.outputTokens }),
              (a: Loose) => ({ key: "cost_usd", score: Number((a as Scored).outputs.cost.toFixed(5)) }),
            ],
          },
        );
        return { config, experiment: done.experimentName };
      }),
    );
    await ls.awaitPendingTraceBatches();
    return Response.json({ dataset, experiments });
  }

  if (action === "report") {
    const figures = riskFigures(holdings as unknown as Holding[]);
    const rows = results.map((r) => {
      const [suite, model, effort, index] = r.custom_id.replace(/^judge-/, "").split("-");
      const config = r.custom_id.startsWith("judge-") ? `judge of ${model} ${effort}` : `${model} ${effort}`;
      if (r.result.type !== "succeeded") return { id: r.custom_id, config, outcome: r.result.type, failed: [r.result.type] };
      const message = r.result.message;
      const text = message.content.map((b) => (b.type === "text" ? b.text : "")).join("");
      const price = PRICE[message.model] ?? PRICE[JUDGE.model];
      const usage = message.usage;
      const cost = (usage.input_tokens * price.input + usage.output_tokens * price.output) / 1e6;
      const base = { id: r.custom_id, config, stop: message.stop_reason, inputTokens: usage.input_tokens, outputTokens: usage.output_tokens, cost };
      if (message.stop_reason === "refusal") return { ...base, outcome: "refusal", failed: ["refusal"] };
      if (r.custom_id.startsWith("judge-")) {
        const verdict = Verdict.safeParse(parse(text));
        return { ...base, outcome: "judged", prompt: VIEW_CASES[Number(index)]?.prompt, verdict: verdict.success ? verdict.data : null, failed: verdict.success ? [] : ["format: not a verdict"] };
      }
      if (suite === "risk") {
        const answer = RiskAnswer.safeParse(parse(text));
        return { ...base, outcome: "graded", failed: answer.success ? gradeRisk(answer.data, figures) : ["format: not the schema"], answer: answer.success ? answer.data : text };
      }
      const c = VIEW_CASES[Number(index)];
      return { ...base, outcome: "graded", prompt: c.prompt, failed: gradeView(text, c, holdings, portfolio).failed, output: text };
    });

    // One line per model and effort.
    const configs = [...new Set(rows.map((r) => r.config))].sort();
    const summary = configs.map((config) => {
      const mine = rows.filter((r) => r.config === config);
      const scores = mine.flatMap((r) => ("verdict" in r && r.verdict ? [r.verdict.score] : []));
      return {
        config,
        runs: mine.length,
        passed: mine.filter((r) => r.failed.length === 0).length,
        meanJudgeScore: scores.length ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)) : undefined,
        meanOutputTokens: Math.round(mine.reduce((a, r) => a + ("outputTokens" in r ? (r.outputTokens ?? 0) : 0), 0) / mine.length),
        costUsd: Number(mine.reduce((a, r) => a + ("cost" in r ? (r.cost ?? 0) : 0), 0).toFixed(4)),
      };
    });
    // Outputs only for runs that failed a check, so the report stays readable.
    const trimmed = rows.map((r) => (r.failed.length || !("output" in r) ? r : { ...r, output: undefined }));
    return Response.json({ batch: batchId, summary, rows: trimmed });
  }

  return new Response("action must be submit, status, report, judge or langsmith", { status: 400 });
}
