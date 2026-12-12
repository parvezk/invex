// The user's portfolio. Every price comes from Yahoo, never from this file. So do names and types.
//
// To add a position, add one line with Yahoo's ticker and how many you hold:
//   { symbol: "NVDA", quantity: 10 },
// Crypto uses Yahoo's pair symbol, for example "BTC-USD".
//
// Optional, per line:
// - type, assetClass: Yahoo only says stock, ETF or crypto. An ETF is counted as a stock ETF and
//   the asset class is assumed to be "US large cap", so set these when that is wrong.
// - name: your own wording in place of Yahoo's.
export type Holding = {
  symbol: string;
  quantity: number;
  name?: string;
  type?: "Stocks" | "Stock ETFs" | "Bonds" | "Bond ETFs" | "Crypto" | "Cash";
  assetClass?: "US large cap" | "US small cap" | "International" | "Bonds" | "Crypto" | "Cash";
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
  // Yahoo quotes no single Treasury note. This is its 10-year Treasury note future, priced per $100 of face value.
  { symbol: "ZN=F", quantity: 50, type: "Bonds", assetClass: "Bonds" },
  // Cash is not looked up on Yahoo: quantity is the amount in dollars.
  { symbol: "CASH", quantity: 4200, name: "US Dollar", type: "Cash", assetClass: "Cash" },
];

export const INDEXES = [
  { symbol: "^GSPC", name: "S&P 500" },
  { symbol: "^IXIC", name: "Nasdaq" },
  { symbol: "^DJI", name: "Dow Jones" },
  { symbol: "^RUT", name: "Russell 2000" },
  { symbol: "^VIX", name: "VIX" },
];

export const WATCHLIST = ["NVDA", "TSLA", "AMZN", "META"];
