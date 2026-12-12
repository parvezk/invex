// Server-only. Yahoo Finance's public chart endpoint: no key, prices can be delayed.
const BASE = "https://query1.finance.yahoo.com/v8/finance/chart/";

type ChartResult = {
  meta: { regularMarketPrice: number; chartPreviousClose: number; shortName?: string; longName?: string; instrumentType?: string };
  indicators: { quote: { close?: (number | null)[] }[] };
};

async function chart(symbol: string, interval: string, range: string): Promise<ChartResult> {
  const url = `${BASE}${encodeURIComponent(symbol)}?interval=${interval}&range=${range}`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, cache: "no-store" });
  if (!res.ok) throw new Error(`Yahoo ${res.status} for ${symbol}`);
  return (await res.json()).chart.result[0];
}

const round = (n: number) => Math.round(n * 100) / 100;

// kind is Yahoo's instrument type: "EQUITY", "ETF", "CRYPTOCURRENCY", "INDEX", ...
export type Quote = { name: string; kind?: string; price: number; change: number; changePct: number; day: number[] };

// Latest price, change against the previous close, and today's 5-minute closes for the sparkline.
export async function getQuote(symbol: string): Promise<Quote> {
  const { meta, indicators } = await chart(symbol, "5m", "1d");
  const change = meta.regularMarketPrice - meta.chartPreviousClose;
  return {
    name: meta.shortName ?? meta.longName ?? symbol,
    kind: meta.instrumentType,
    price: round(meta.regularMarketPrice),
    change: round(change),
    changePct: round((change / meta.chartPreviousClose) * 100),
    day: (indicators.quote[0].close ?? []).filter((c): c is number => c !== null).map(round),
  };
}

// Year-to-date return in percent. For range=ytd, chartPreviousClose is last year's final close.
export async function getYtdPct(symbol: string): Promise<number> {
  const { meta } = await chart(symbol, "1d", "ytd");
  return round((meta.regularMarketPrice / meta.chartPreviousClose - 1) * 100);
}
