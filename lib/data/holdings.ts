// The user's portfolio: what they own and what they paid. Prices come from Yahoo.
export type Holding = {
  symbol: string;
  name: string;
  type: "Stocks" | "Stock ETFs" | "Bonds" | "Bond ETFs" | "Crypto" | "Cash";
  assetClass: "US large cap" | "US small cap" | "International" | "Bonds" | "Crypto" | "Cash";
  quantity: number;
  cost: number; // per unit
  yahoo?: string; // Yahoo symbol when it differs from `symbol`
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
