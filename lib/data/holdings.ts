// The user's portfolio. Prices, names and types come from Yahoo.
//
// To add a position, add one line with Yahoo's ticker and how many you hold:
//   { symbol: "NVDA", quantity: 10 },
// Crypto uses Yahoo's pair symbol, for example "BTC-USD".
//
// Optional, per line:
// - cost: what you paid per unit. Without it the position has no gain/loss.
// - type, assetClass: Yahoo only says stock, ETF or crypto. An ETF is counted as a stock ETF and
//   the asset class is assumed to be "US large cap", so set these when that is wrong.
// - name, fixedPrice: for a holding Yahoo has no quote for.
export type Holding = {
  symbol: string;
  quantity: number;
  cost?: number;
  name?: string;
  type?: "Stocks" | "Stock ETFs" | "Bonds" | "Bond ETFs" | "Crypto" | "Cash";
  assetClass?: "US large cap" | "US small cap" | "International" | "Bonds" | "Crypto" | "Cash";
  fixedPrice?: number;
};

export const HOLDINGS: Holding[] = [
  { symbol: "AAPL", quantity: 40 },
  { symbol: "MSFT", quantity: 18 },
  { symbol: "CROX", quantity: 30, assetClass: "US small cap" },
  { symbol: "VOO", quantity: 25 },
  { symbol: "IWM", quantity: 20, assetClass: "US small cap" },
  { symbol: "VXUS", quantity: 80, assetClass: "International" },
  { symbol: "BND", quantity: 90, type: "Bond ETFs", assetClass: "Bonds" },
  { symbol: "BTC-USD", quantity: 0.06 },
  // Yahoo has no quote for these two, so they carry their own name, type and price.
  { symbol: "UST", quantity: 50, name: "US Treasury Note 4.25% 2034", type: "Bonds", assetClass: "Bonds", fixedPrice: 99.42 },
  { symbol: "CASH", quantity: 4200, name: "US Dollar", type: "Cash", assetClass: "Cash", fixedPrice: 1 },
];

export const INDEXES = [
  { symbol: "^GSPC", name: "S&P 500" },
  { symbol: "^IXIC", name: "Nasdaq" },
  { symbol: "^DJI", name: "Dow Jones" },
  { symbol: "^RUT", name: "Russell 2000" },
  { symbol: "^VIX", name: "VIX" },
];

export const WATCHLIST = ["NVDA", "TSLA", "AMZN", "META"];
