// The user's portfolio: what they own and what they paid. Prices come from Yahoo.
//
// To add a position, add one line with the ticker and how many you hold:
//   { symbol: "NVDA", quantity: 10 },
// Add `cost` (what you paid per unit) to see its gain/loss. Without it, the gain shows a dash
// and the position is left out of the total gain/loss.
// The name comes from Yahoo. So does the type: a stock, an ETF (counted as a stock ETF) or crypto.
// The asset class is assumed to be "US large cap" (or "Crypto"). Set `type` and `assetClass`
// yourself when that is wrong: a bond ETF, a small cap, an international fund.
export type Holding = {
  symbol: string;
  quantity: number;
  cost?: number; // per unit
  name?: string;
  type?: "Stocks" | "Stock ETFs" | "Bonds" | "Bond ETFs" | "Crypto" | "Cash";
  assetClass?: "US large cap" | "US small cap" | "International" | "Bonds" | "Crypto" | "Cash";
  yahoo?: string; // Yahoo symbol when it differs from `symbol`, e.g. "BTC-USD"
  fixedPrice?: number; // for holdings Yahoo has no quote for
};

export const HOLDINGS: Holding[] = [
  { symbol: "AAPL", name: "Apple Inc.", type: "Stocks", assetClass: "US large cap", quantity: 40, cost: 182.05 },
  { symbol: "MSFT", name: "Microsoft Corp.", type: "Stocks", assetClass: "US large cap", quantity: 18, cost: 391.19 },
  { symbol: "CROX", name: "Crocs Inc.", type: "Stocks", assetClass: "US small cap", quantity: 30, cost: 109.95 },
  { symbol: "VOO", name: "Vanguard S&P 500 ETF", type: "Stock ETFs", assetClass: "US large cap", quantity: 25, cost: 453.09 },
  { symbol: "IWM", name: "iShares Russell 2000 ETF", type: "Stock ETFs", assetClass: "US small cap", quantity: 20, cost: 231.68 },
  { symbol: "VXUS", name: "Vanguard Total Intl Stock ETF", type: "Stock ETFs", assetClass: "International", quantity: 80, cost: 66.07 },
  // An individual Treasury note has no Yahoo quote, so its price is fixed here.
  { symbol: "UST", name: "US Treasury Note 4.25% 2034", type: "Bonds", assetClass: "Bonds", quantity: 50, cost: 100, fixedPrice: 99.42 },
  { symbol: "BND", name: "Vanguard Total Bond Market ETF", type: "Bond ETFs", assetClass: "Bonds", quantity: 90, cost: 72.55 },
  { symbol: "BTC", name: "Bitcoin", type: "Crypto", assetClass: "Crypto", quantity: 0.06, cost: 72750, yahoo: "BTC-USD" },
  { symbol: "CASH", name: "US Dollar", type: "Cash", assetClass: "Cash", quantity: 4200, cost: 1, fixedPrice: 1 },
];

export const INDEXES = [
  { symbol: "^GSPC", name: "S&P 500" },
  { symbol: "^IXIC", name: "Nasdaq" },
  { symbol: "^DJI", name: "Dow Jones" },
  { symbol: "^RUT", name: "Russell 2000" },
  { symbol: "^VIX", name: "VIX" },
];

export const WATCHLIST = ["NVDA", "TSLA", "AMZN", "META"];
