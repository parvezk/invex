import { anthropic } from "@ai-sdk/anthropic";
import { streamText } from "ai";
import { derive, type Row } from "@/lib/agent/derive";
import { INSTRUCTIONS } from "@/lib/agent/instructions";

// POST { prompt, holdings } streams A2UI messages as JSON Lines for the portfolio view.
export async function POST(req: Request) {
  const { prompt, holdings }: { prompt: string; holdings: Row[] } = await req.json();

  // Claude only needs to know what the holdings are, not their numbers.
  const known = holdings.map(({ symbol, name, type, assetClass }) => ({ symbol, name, type, assetClass }));
  const result = streamText({
    model: anthropic("claude-opus-5-5"),
    instructions: INSTRUCTIONS,
    prompt: `Holdings:\n${JSON.stringify(known)}\n\nRequest: ${prompt}`,
    providerOptions: { anthropic: { effort: "medium" } },
    onError: ({ error }) => console.error(error),
  });

  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      // Forward each complete line. A "derive" line becomes a real updateDataModel message.
      const forward = (line: string) => {
        if (!line.trim().startsWith("{")) return;
        const message = JSON.parse(line);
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
