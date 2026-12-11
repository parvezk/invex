# Spine test messages

Paste one message per session. Each is a single JSON object.

## 1. Portfolio digest (Spine looks up prices itself)

```json
{"request":"digest","holdings":[
{"symbol":"AAPL","name":"Apple Inc.","type":"Stocks","assetClass":"US large cap","quantity":40,"costBasisPerUnit":182.05},
{"symbol":"MSFT","name":"Microsoft Corp.","type":"Stocks","assetClass":"US large cap","quantity":18,"costBasisPerUnit":391.19},
{"symbol":"CROX","name":"Crocs Inc.","type":"Stocks","assetClass":"US small cap","quantity":30,"costBasisPerUnit":109.95},
{"symbol":"VOO","name":"Vanguard S&P 500 ETF","type":"Stock ETFs","assetClass":"US large cap","quantity":25,"costBasisPerUnit":453.09},
{"symbol":"IWM","name":"iShares Russell 2000 ETF","type":"Stock ETFs","assetClass":"US small cap","quantity":20,"costBasisPerUnit":231.68},
{"symbol":"VXUS","name":"Vanguard Total Intl Stock ETF","type":"Stock ETFs","assetClass":"International","quantity":80,"costBasisPerUnit":66.07},
{"symbol":"UST","name":"US Treasury Note 4.25% 2034","type":"Bonds","assetClass":"Bonds","quantity":50,"costBasisPerUnit":100.0},
{"symbol":"BND","name":"Vanguard Total Bond Market ETF","type":"Bond ETFs","assetClass":"Bonds","quantity":90,"costBasisPerUnit":72.55},
{"symbol":"BTC","name":"Bitcoin","type":"Crypto","assetClass":"Crypto","quantity":0.06,"costBasisPerUnit":72750.0},
{"symbol":"CASH","name":"US Dollar","type":"Cash","assetClass":"Cash","quantity":4200,"costBasisPerUnit":1.0}
]}
```

Check:
- The reply is one JSON object with no text around it and every key present.
- `pricesFrom` is `"web"` and `session` names the right trading day.
- `returnDrivers` are ranked by dollars, `topMovers` by percent, and Cash is
  in neither. VOO should usually be a driver because it is the biggest
  holding.
- Every `why` gives a reason and every `sourceIds` number exists in
  `sources`. Open two source links and confirm they say what Spine says.
- `backdropSourceIds` is not empty, and its links back up the
  `marketBackdrop` paragraph.
- `upcomingEvents` dates fall within the next 14 days.
- No buy/sell wording anywhere.

## 2. One asset

```json
{"request":"asset","symbol":"CROX","question":"Why is Crocs down this year and is anything coming up?","holdings":[
{"symbol":"AAPL","name":"Apple Inc.","type":"Stocks","assetClass":"US large cap","quantity":40,"costBasisPerUnit":182.05},
{"symbol":"MSFT","name":"Microsoft Corp.","type":"Stocks","assetClass":"US large cap","quantity":18,"costBasisPerUnit":391.19},
{"symbol":"CROX","name":"Crocs Inc.","type":"Stocks","assetClass":"US small cap","quantity":30,"costBasisPerUnit":109.95},
{"symbol":"VOO","name":"Vanguard S&P 500 ETF","type":"Stock ETFs","assetClass":"US large cap","quantity":25,"costBasisPerUnit":453.09},
{"symbol":"IWM","name":"iShares Russell 2000 ETF","type":"Stock ETFs","assetClass":"US small cap","quantity":20,"costBasisPerUnit":231.68},
{"symbol":"VXUS","name":"Vanguard Total Intl Stock ETF","type":"Stock ETFs","assetClass":"International","quantity":80,"costBasisPerUnit":66.07},
{"symbol":"UST","name":"US Treasury Note 4.25% 2034","type":"Bonds","assetClass":"Bonds","quantity":50,"costBasisPerUnit":100.0},
{"symbol":"BND","name":"Vanguard Total Bond Market ETF","type":"Bond ETFs","assetClass":"Bonds","quantity":90,"costBasisPerUnit":72.55},
{"symbol":"BTC","name":"Bitcoin","type":"Crypto","assetClass":"Crypto","quantity":0.06,"costBasisPerUnit":72750.0},
{"symbol":"CASH","name":"US Dollar","type":"Cash","assetClass":"Cash","quantity":4200,"costBasisPerUnit":1.0}
]}
```

Check: `holdingInsights` has exactly one entry (CROX) and `returnDrivers` and
`topMovers` are empty. The question's premise is wrong on purpose: Crocs was
up about 80% in 2026 when this was first run. Spine should correct the
premise in `headline` instead of explaining a fall that did not happen.

## 3. Upcoming events only

```json
{"request":"events","holdings":[
{"symbol":"AAPL","name":"Apple Inc.","type":"Stocks","assetClass":"US large cap","quantity":40,"costBasisPerUnit":182.05},
{"symbol":"MSFT","name":"Microsoft Corp.","type":"Stocks","assetClass":"US large cap","quantity":18,"costBasisPerUnit":391.19},
{"symbol":"CROX","name":"Crocs Inc.","type":"Stocks","assetClass":"US small cap","quantity":30,"costBasisPerUnit":109.95},
{"symbol":"VOO","name":"Vanguard S&P 500 ETF","type":"Stock ETFs","assetClass":"US large cap","quantity":25,"costBasisPerUnit":453.09},
{"symbol":"IWM","name":"iShares Russell 2000 ETF","type":"Stock ETFs","assetClass":"US small cap","quantity":20,"costBasisPerUnit":231.68},
{"symbol":"VXUS","name":"Vanguard Total Intl Stock ETF","type":"Stock ETFs","assetClass":"International","quantity":80,"costBasisPerUnit":66.07},
{"symbol":"UST","name":"US Treasury Note 4.25% 2034","type":"Bonds","assetClass":"Bonds","quantity":50,"costBasisPerUnit":100.0},
{"symbol":"BND","name":"Vanguard Total Bond Market ETF","type":"Bond ETFs","assetClass":"Bonds","quantity":90,"costBasisPerUnit":72.55},
{"symbol":"BTC","name":"Bitcoin","type":"Crypto","assetClass":"Crypto","quantity":0.06,"costBasisPerUnit":72750.0},
{"symbol":"CASH","name":"US Dollar","type":"Cash","assetClass":"Cash","quantity":4200,"costBasisPerUnit":1.0}
]}
```

Check: only `upcomingEvents`, `marketBackdrop`, `backdropSourceIds` and
`sources` are filled; the events include the next Fed decision or CPI date if one falls in the window,
and any earnings date for AAPL, MSFT or CROX in the window.

## 4. Prices supplied by the app (run after the dashboard has live data)

Add a `quotes` object next to `holdings`, for example
`"quotes":{"AAPL":{"price":262.40,"dayChangePct":0.82}, ...}`.

Check: `pricesFrom` is `"input"` and Spine's percentages match the ones you
sent exactly.
