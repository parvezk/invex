// Server-only. Builds the dashboard's A2UI data model from live quotes.
import { HOLDINGS, INDEXES, WATCHLIST, type Holding } from "./holdings";
import { getQuote, getYearStart } from "./yahoo";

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

// One row per holding. Null when Yahoo has no quote for it: there is no price to show.
async function holdingRow(h: Holding) {
  const { symbol, quantity } = h;
  // Cash is the one holding Yahoo is not asked about: a dollar is worth a dollar.
  const isCash = h.type === "Cash";
  const quote = isCash ? null : await orNull(getQuote(symbol));
  const price = isCash ? 1 : quote?.price;
  if (price === undefined) return null;
  // A line with only ticker and quantity gets the rest from Yahoo (see holdings.ts).
  const name = h.name ?? quote?.name ?? symbol;
  const type = h.type ?? TYPE_BY_KIND[quote?.kind ?? ""] ?? "Stocks";
  const assetClass = h.assetClass ?? (type === "Crypto" ? "Crypto" : "US large cap");
  // Gain is year-to-date: today's price against Yahoo's last close of the year before.
  const yearStart = isCash ? null : await orNull(getYearStart(symbol));
  const inYtdChart = type === "Stocks" || type === "Stock ETFs";
  return {
    symbol, name, type, assetClass, quantity, price,
    dayChangePct: quote?.changePct ?? 0,
    dayChange: round((quote?.change ?? 0) * quantity),
    value: round(price * quantity),
    gain: yearStart ? round((price - yearStart) * quantity) : undefined,
    ytdPct: yearStart && inYtdChart ? round((price / yearStart - 1) * 100) : undefined,
  };
}

export async function buildDataModel() {
  const [indexQuotes, watchlist, holdingRows] = await Promise.all([
    Promise.all(INDEXES.map((i) => orNull(getQuote(i.symbol)))),
    Promise.all(WATCHLIST.map((t) => orNull(watchItem(t)))),
    Promise.all(HOLDINGS.map(holdingRow)),
  ]);

  // Indexes, watchlist items and holdings without a quote are left out.
  const rows = holdingRows.filter((r) => r !== null);
  const indexes = INDEXES.flatMap((i, n) => {
    const q = indexQuotes[n];
    return q ? [{ name: i.name, points: q.price, change: q.change, changePct: q.changePct, day: q.day }] : [];
  });

  const totalValue = sum(rows.map((r) => r.value));
  // Year-to-date gain and its percentage, over the holdings that have one (cash does not).
  const gains = rows.flatMap((r) => (r.gain === undefined ? [] : [{ gain: r.gain, start: r.value - r.gain }]));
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
    spine: { busy: false, state: "idle", status: "", symbol: "" },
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
      totalGainPct: totalGain === undefined ? undefined : round((totalGain / sum(gains.map((g) => g.start))) * 100),
      cash: holdings.find((h) => h.type === "Cash")?.value ?? 0,
      holdings,
      byType: share("type"),
      byClass: share("assetClass"),
    },
  };
}
