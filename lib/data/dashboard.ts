// Server-only. Builds the dashboard's A2UI data model from live quotes.
import { HOLDINGS, INDEXES, WATCHLIST } from "./holdings";
import { getQuote, getYtdPct } from "./yahoo";

const round = (n: number) => Math.round(n * 100) / 100;
const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);

export async function watchItem(ticker: string) {
  const { name, price, change, changePct, day } = await getQuote(ticker);
  return { ticker, name, price, change, changePct, day };
}

async function holdingRow(h: (typeof HOLDINGS)[number]) {
  const { symbol, name, type, assetClass, quantity } = h;
  const quote = h.fixedPrice === undefined ? await getQuote(h.yahoo ?? symbol) : null;
  const price = quote?.price ?? h.fixedPrice!;
  const hasYtd = type === "Stocks" || type === "Stock ETFs";
  return {
    symbol, name, type, assetClass, quantity, price,
    dayChangePct: quote?.changePct ?? 0,
    dayChange: round((quote?.change ?? 0) * quantity),
    value: round(price * quantity),
    gain: round((price - h.cost) * quantity),
    ytdPct: hasYtd ? await getYtdPct(symbol) : undefined,
  };
}

export async function buildDataModel() {
  const [indexQuotes, watchlist, rows] = await Promise.all([
    Promise.all(INDEXES.map((i) => getQuote(i.symbol))),
    Promise.all(WATCHLIST.map(watchItem)),
    Promise.all(HOLDINGS.map(holdingRow)),
  ]);

  const indexes = INDEXES.map((i, n) => {
    const q = indexQuotes[n];
    return { name: i.name, points: q.price, change: q.change, changePct: q.changePct, day: q.day };
  });

  const totalValue = sum(rows.map((r) => r.value));
  const totalGain = sum(rows.map((r) => r.gain));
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
    summary: `The ${indexes.map(moved).join(", the ")}.`,
    indexes,
    watchlist,
    portfolio: {
      totalValue: round(totalValue),
      dayChange: round(dayChange),
      dayChangePct: round((dayChange / (totalValue - dayChange)) * 100),
      totalGain: round(totalGain),
      totalGainPct: round((totalGain / (totalValue - totalGain)) * 100),
      cash: holdings.find((h) => h.type === "Cash")?.value ?? 0,
      holdings,
      byType: share("type"),
      byClass: share("assetClass"),
    },
  };
}
