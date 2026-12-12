// Server-only. Builds the dashboard's A2UI data model from live quotes.
import { HOLDINGS, INDEXES, WATCHLIST, type Holding } from "./holdings";
import { getQuote, getYtdPct } from "./yahoo";

const round = (n: number) => Math.round(n * 100) / 100;
const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);
// A failed Yahoo call (429, unknown symbol) becomes null instead of failing the whole page.
const orNull = <T,>(p: Promise<T>) => p.catch(() => null);

export async function watchItem(ticker: string) {
  const { name, price, change, changePct, day } = await getQuote(ticker);
  return { ticker, name, price, change, changePct, day };
}

// What Yahoo calls an instrument, as a holding type. Anything else counts as a stock.
const TYPE_BY_KIND: Record<string, Holding["type"]> = { ETF: "Stock ETFs", CRYPTOCURRENCY: "Crypto" };

async function holdingRow(h: Holding) {
  const { symbol, quantity } = h;
  const quote = h.fixedPrice === undefined ? await orNull(getQuote(symbol)) : null;
  // A line with only ticker, quantity and cost gets the rest from Yahoo (see holdings.ts).
  const name = h.name ?? quote?.name ?? symbol;
  const type = h.type ?? TYPE_BY_KIND[quote?.kind ?? ""] ?? "Stocks";
  const assetClass = h.assetClass ?? (type === "Crypto" ? "Crypto" : "US large cap");
  // No quote: show the holding at what was paid (zero when no cost is given), so totals still add up.
  const price = quote?.price ?? h.fixedPrice ?? h.cost ?? 0;
  const hasYtd = type === "Stocks" || type === "Stock ETFs";
  return {
    symbol, name, type, assetClass, quantity, price,
    dayChangePct: quote?.changePct ?? 0,
    dayChange: round((quote?.change ?? 0) * quantity),
    value: round(price * quantity),
    gain: h.cost === undefined ? undefined : round((price - h.cost) * quantity),
    ytdPct: hasYtd ? ((await orNull(getYtdPct(symbol))) ?? undefined) : undefined,
  };
}

export async function buildDataModel() {
  const [indexQuotes, watchlist, rows] = await Promise.all([
    Promise.all(INDEXES.map((i) => orNull(getQuote(i.symbol)))),
    Promise.all(WATCHLIST.map((t) => orNull(watchItem(t)))),
    Promise.all(HOLDINGS.map(holdingRow)),
  ]);

  // Indexes and watchlist items without a quote are left out.
  const indexes = INDEXES.flatMap((i, n) => {
    const q = indexQuotes[n];
    return q ? [{ name: i.name, points: q.price, change: q.change, changePct: q.changePct, day: q.day }] : [];
  });

  const totalValue = sum(rows.map((r) => r.value));
  // Gain and its percentage count only the holdings that have a cost. No costs at all: no total.
  const gains = rows.flatMap((r) => (r.gain === undefined ? [] : [{ gain: r.gain, cost: r.value - r.gain }]));
  const totalGain = gains.length ? sum(gains.map((g) => g.gain)) : undefined;
  const dayChange = sum(rows.map((r) => r.dayChange));
  const holdings = rows.map((r) => ({ ...r, weightPct: round((r.value / totalValue) * 100) }));

  // Share of the portfolio per group, in first-seen order.
  const share = (key: "type" | "assetClass") =>
    [...new Set(holdings.map((h) => h[key]))].map((name) => ({
      name,
      pct: round(sum(holdings.filter((h) => h[key] === name).map((h) => h.weightPct))),
    }));

  const moved = (i: (typeof indexes)[number]) =>
    `${i.name} ${i.changePct >= 0 ? "rose" : "fell"} ${Math.abs(i.changePct)}% to ${i.points.toLocaleString("en-US")}`;

  return {
    view: "charts",
    newTicker: "",
    prompt: "",
    busy: false,
    spine: { busy: false, state: "idle", status: "" },
    model: "claude-opus-5-5",
    effort: "medium",
    summary: `The ${indexes.map(moved).join(", the ")}.`,
    indexes,
    watchlist: watchlist.filter((w) => w !== null),
    portfolio: {
      totalValue: round(totalValue),
      dayChange: round(dayChange),
      dayChangePct: round((dayChange / (totalValue - dayChange)) * 100),
      totalGain: totalGain === undefined ? undefined : round(totalGain),
      totalGainPct: totalGain === undefined ? undefined : round((totalGain / sum(gains.map((g) => g.cost))) * 100),
      cash: holdings.find((h) => h.type === "Cash")?.value ?? 0,
      holdings,
      byType: share("type"),
      byClass: share("assetClass"),
    },
  };
}
