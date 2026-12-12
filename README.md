# InveX

Investment portfolio view. A throwaway proof of concept for generative UI with
[A2UI](https://a2ui.org/): a fixed dashboard shell (market indexes, watchlist)
plus a portfolio column that Claude generates from a prompt, all rendered from
a custom A2UI catalog.

## Run

```bash
pnpm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY
pnpm dev
```

`INVEX_SAMPLE=1 pnpm dev` renders made-up sample data instead of live quotes.

## Layout

| Path                  | What                                                     |
| --------------------- | -------------------------------------------------------- |
| `app/`                | Next.js pages and routes                                 |
| `lib/data/`           | Holdings list and live Yahoo quotes for the data model   |
| `lib/sample/`         | Hand-written A2UI messages: the layout plus sample data  |
| `lib/catalog/`        | Custom A2UI catalog (schemas)                            |
| `components/catalog/` | React component per catalog entry                        |
| `design/`             | Claude Design exports (`drafts/`, `approved/`)           |
| `DESIGN.md`           | Design system notes                                      |
| `.claude/`            | `catalog-design-agent` subagent and its skills           |

Market data comes from Yahoo Finance's public chart endpoint. Prices may be
delayed. Not investment advice.
