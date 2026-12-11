---
name: market-quotes
description: Looks up the latest price, day change and 1W/3M/YTD/1Y performance for stocks, ETFs, indexes and crypto from Yahoo Finance in one command. Use whenever you need current prices or recent performance and the input did not supply them.
---

# Market quotes

Run the script in this folder with every symbol you need in one call:

```bash
python3 quotes.py AAPL MSFT VOO BTC-USD ^GSPC
```

It prints one JSON object keyed by symbol:

```json
{"AAPL": {"price": 262.4, "dayChangePct": 0.82, "pct1W": 1.9, "pct3M": 8.4,
          "pctYTD": 14.2, "pct1Y": 21.0, "currency": "USD",
          "sessionDate": "2026-12-11"}}
```

A symbol that fails comes back as `{"error": "..."}`. Fall back to a web
search for that symbol only.

## Symbols

- Stocks and ETFs: the plain ticker (`AAPL`, `VOO`).
- Crypto: add `-USD` (`BTC-USD`, `ETH-USD`).
- Indexes: `^GSPC` S&P 500, `^IXIC` Nasdaq, `^DJI` Dow, `^RUT` Russell 2000,
  `^VIX` VIX, `^TNX` 10-year Treasury yield.
- Cash has no quote: price 1, change 0.
- An individual bond has no ticker here. Describe it through `^TNX` (bond
  prices fall when yields rise) and say its price was not looked up.

## Notes

- `sessionDate` is the trading day the price belongs to. Use it for the
  `session` field.
- Prices can be delayed about 15 minutes during market hours.
- The script needs the sandbox to reach `query1.finance.yahoo.com`. If every
  symbol errors, the environment's network is blocking it: use web search.
