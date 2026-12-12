import { anthropic } from "@ai-sdk/anthropic";
import { streamText } from "ai";
import { derive, type Row } from "@/lib/agent/derive";
import { INSTRUCTIONS } from "@/lib/agent/instructions";

// What the model and effort switches next to the prompt box may ask for. The first of each is the default.
const MODELS = ["claude-opus-5-5", "claude-fable-5-2"] as const;
const EFFORTS = ["medium", "low", "high", "xhigh", "max"] as const;
const pick = <T extends string>(allowed: readonly T[], value: unknown) => allowed.find((a) => a === value) ?? allowed[0];

// POST { prompt, holdings, model, effort } streams A2UI messages as JSON Lines for the portfolio view.
export async function POST(req: Request) {
  // Only this app's own page may call the route, and prompts stay short.
  // Not real auth (a script can fake Origin); Vercel Deployment Protection is the real gate.
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host")) return new Response("Forbidden", { status: 403 });
  const { prompt, holdings, model, effort }: { prompt: string; holdings: Row[]; model?: string; effort?: string } =
    await req.json();
  if (typeof prompt !== "string" || prompt.length > 500) return new Response("Prompt too long", { status: 400 });

  // Claude only needs to know what the holdings are, not their numbers.
  const known = holdings.map(({ symbol, name, type, assetClass }) => ({ symbol, name, type, assetClass }));
  const result = streamText({
    model: anthropic(pick(MODELS, model)),
    instructions: INSTRUCTIONS,
    prompt: `Holdings:\n${JSON.stringify(known)}\n\nRequest: ${prompt}`,
    providerOptions: { anthropic: { effort: pick(EFFORTS, effort) } },
    onError: ({ error }) => console.error(error),
  });

  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      // Forward each complete line. A "derive" line becomes a real updateDataModel message.
      // Lines that aren't JSON, and derives outside /gen/, are dropped.
      const forward = (line: string) => {
        if (!line.trim().startsWith("{")) return;
        let message;
        try {
          message = JSON.parse(line);
        } catch {
          return;
        }
        if (message.derive && !String(message.derive.path).startsWith("/gen/")) return;
        const out = message.derive
          ? {
              version: "1.0",
              updateDataModel: {
                surfaceId: "dashboard",
                path: message.derive.path,
                value: derive(holdings, message.derive),
              },
            }
          : message;
        controller.enqueue(encoder.encode(JSON.stringify(out) + "\n"));
      };

      let buffer = "";
      for await (const text of result.textStream) {
        const lines = (buffer + text).split("\n");
        buffer = lines.pop()!;
        lines.forEach(forward);
      }
      forward(buffer);
      controller.close();
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson" } });
}
