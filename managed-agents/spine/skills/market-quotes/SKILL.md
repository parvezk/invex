---
name: market-quotes
description: Looks up the latest price, day change and 1W/3M/YTD/1Y performance for stocks, ETFs, indexes and crypto from Yahoo Finance in one command. Use whenever you need current prices or recent performance and the input did not supply them.
---

# Market quotes

Save the script below as `/tmp/quotes.py` once per session, then run it with
every symbol you need in one call:

```bash
python3 /tmp/quotes.py AAPL MSFT VOO BTC-USD ^GSPC
```

```python
#!/usr/bin/env python3
"""Print latest price and performance for each symbol as one JSON object."""
import json
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone

BASE = "https://query1.finance.yahoo.com/v8/finance/chart/"


def fetch(symbol):
    url = BASE + urllib.parse.quote(symbol) + "?interval=1d&range=1y"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=15) as res:
        return json.load(res)["chart"]["result"][0]


def pct(now, then):
    return round((now - then) / then * 100, 2) if then else None


def quote(result):
    meta = result["meta"]
    stamps = result["timestamp"]
    closes = result["indicators"]["quote"][0]["close"]
    bars = [(t, c) for t, c in zip(stamps, closes) if c is not None]
    price = meta["regularMarketPrice"]
    year = datetime.fromtimestamp(bars[-1][0], timezone.utc).year
    last_year = [c for t, c in bars if datetime.fromtimestamp(t, timezone.utc).year < year]

    def back(n):
        return bars[-1 - n][1] if len(bars) > n else None

    return {
        "price": round(price, 2),
        "dayChangePct": pct(price, back(1)),
        "pct1W": pct(price, back(5)),
        "pct3M": pct(price, back(63)),
        "pctYTD": pct(price, last_year[-1] if last_year else None),
        "pct1Y": pct(price, bars[0][1]),
        "currency": meta.get("currency"),
        "sessionDate": datetime.fromtimestamp(bars[-1][0], timezone.utc).strftime("%Y-%m-%d"),
    }


def main():
    out = {}
    for symbol in sys.argv[1:]:
        try:
            out[symbol] = quote(fetch(symbol))
        except Exception as err:  # one bad symbol should not lose the rest
            out[symbol] = {"error": str(err)}
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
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
