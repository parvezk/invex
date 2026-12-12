import { anthropicClient } from "@/lib/tracing";
import { panelsMessage, toInsights } from "@/lib/spine/insights";

// A digest takes a few minutes: Spine searches the web before it answers.
export const maxDuration = 300;

type Holding = {
  symbol: string; name: string; type: string; assetClass: string;
  quantity: number; price: number; dayChangePct: number; value: number;
};

// One line for the loader, from the tool Spine is using.
function describe(name: string, input: Record<string, unknown>) {
  if (name === "web_search") return `Searching: ${input.query}`;
  if (name === "web_fetch") return `Reading ${new URL(String(input.url)).hostname}`;
  return "Working through the numbers";
}

// POST { holdings, request, symbol } runs one Spine session (a Claude Managed Agent) and streams
// A2UI messages as JSON Lines: status lines while it works, then the result.
// request: "digest" (whole portfolio), "events" (next 14 days) or "asset" (one holding, named by symbol).
export async function POST(req: Request) {
  // Same gate as /api/view: only this app's own page may call the route.
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host")) return new Response("Forbidden", { status: 403 });
  const { SPINE_AGENT_ID, SPINE_ENVIRONMENT_ID } = process.env;
  if (!SPINE_AGENT_ID || !SPINE_ENVIRONMENT_ID) {
    return new Response("Spine is not set up: add SPINE_AGENT_ID and SPINE_ENVIRONMENT_ID.", { status: 500 });
  }
  const { holdings, request, symbol }: { holdings: Holding[]; request?: string; symbol?: string } = await req.json();
  const kind = request === "events" || request === "asset" ? request : "digest";
  if (kind === "asset" && !holdings.some((h) => h.symbol === symbol)) return new Response("Unknown holding", { status: 400 });

  // Spine's input: the holdings, plus the prices already on screen so its numbers match the dashboard.
  const input = {
    request: kind,
    ...(kind === "asset" ? { symbol } : {}),
    holdings: holdings.map((h) => ({
      symbol: h.symbol, name: h.name, type: h.type, assetClass: h.assetClass,
      quantity: h.quantity, costBasisPerUnit: null, // the app keeps no cost basis
    })),
    quotes: Object.fromEntries(holdings.map((h) => [h.symbol, { price: h.price, dayChangePct: h.dayChangePct }])),
  };

  const client = anthropicClient("Spine");
  const session = await client.beta.sessions.create({
    agent: SPINE_AGENT_ID,
    environment_id: SPINE_ENVIRONMENT_ID,
    // Hard stop for one session: $3.00.
    budget: { type: "limit", max_list_cost: { amount: "300", currency: "USD" } },
  });
  // Open the stream first, then send: the stream only carries events from the moment it opens.
  const stream = await client.beta.sessions.events.stream(session.id);
  await client.beta.sessions.events.send(session.id, {
    events: [{ type: "user.message", content: [{ type: "text", text: JSON.stringify(input) }] }],
  });

  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      const send = (message: unknown) => controller.enqueue(encoder.encode(JSON.stringify(message) + "\n"));
      const update = (path: string, value: unknown) =>
        send({ version: "1.0", updateDataModel: { surfaceId: "dashboard", path, value } });

      let answer = "";
      for await (const event of stream) {
        if (event.type === "agent.tool_use") {
          update("/spine/status", describe(event.name, event.input));
          // Nobody is here to approve a tool call that asks, so decline it.
          if (event.evaluated_permission === "ask") {
            await client.beta.sessions.events.send(session.id, {
              events: [{ type: "user.tool_confirmation", tool_use_id: event.id, result: "deny" }],
            });
          }
        }
        // Spine's last message is the result.
        if (event.type === "agent.message") answer = event.content.map((b) => (b.type === "text" ? b.text : "")).join("");
        if (event.type === "session.status_terminated") break;
        if (event.type === "session.status_idle" && event.stop_reason.type !== "requires_action") break;
      }

      try {
        const insights = toInsights(JSON.parse(answer));
        update("/spine/digest", insights);
        send(panelsMessage(insights));
        update("/spine/state", "ready");
      } catch (error) {
        console.error(error, answer);
      }
      controller.close();
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson" } });
}
