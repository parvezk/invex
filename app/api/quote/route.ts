import { watchItem } from "@/lib/data/dashboard";

// GET /api/quote?symbol=NVDA returns one watchlist item with a live quote.
export async function GET(req: Request) {
  const symbol = new URL(req.url).searchParams.get("symbol")?.toUpperCase() ?? "";
  if (!/^[A-Z0-9.^=-]{1,20}$/.test(symbol)) return Response.json({ error: "Bad symbol" }, { status: 400 });
  try {
    return Response.json(await watchItem(symbol));
  } catch {
    return Response.json({ error: `No quote for ${symbol}` }, { status: 404 });
  }
}
