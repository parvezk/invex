# InveX design

Claude Design artifact: https://claude.ai/artifact/K2uNgqrVmUkAd9oUyhL4SG
(private to the owner; artboards: Dashboard (charts view), Portfolio column (table view), Component sheet)

Status: **draft, not approved.** The download is in `design/drafts/project/`.
When the owner approves it, move it to `design/approved/`; that regenerates
`app/tokens.css` (see `.claude/skills/design-tokens/SKILL.md`).

`design/drafts/render-check.png` is a screenshot of the app's home page, not of the design.

## Look

Dark, dense, finance-terminal. Flat surfaces with 1px borders, no shadows, no
gradients. Sans for labels and copy, monospace with tabular figures for every
number. Green and red mean up and down and nothing else, and a change always
carries a sign (and an arrow on index tiles) so it does not rely on color alone.

## Tokens

Source: the `:root{}` block in the `<helmet>` of `Main.dc.html`. Copy: `app/tokens.css` (generated).

| Token | Value | Use |
| --- | --- | --- |
| `--color-bg` | `#0b0e11` | page |
| `--color-surface` | `#12161b` | cards, tiles, inputs, table |
| `--color-surface-2` | `#1a2028` | table head, default button, selected switch segment |
| `--color-border` | `#262d36` | every border and axis line |
| `--color-text` | `#e6e9ed` | text and numbers |
| `--color-muted` | `#8b949e` | labels, names, axis ticks, unchanged values |
| `--color-up` / `--color-down` | `#34c77b` / `#f0556a` | positive / negative change |
| `--color-accent` | `#5b9cf5` | primary button |
| `--color-series-1` … `-6` | `#5b9cf5 #e3a857 #34c7b5 #b48ef0 #f08a5b #93a1b3` | chart series and legend swatches, in data order |
| `--font-sans` | Geist | labels, copy |
| `--font-mono` | Geist Mono | numbers, tickers |
| `--font-size-xs` / `sm` / `md` / `lg` | 11 / 12 / 13 / 18 px | labels / table and controls / body / headline numbers |
| `--space-1` … `-5` | 4 / 8 / 12 / 16 / 24 px | gaps and padding |
| `--radius-1` / `-2` | 4 / 6 px | controls / cards |

`app/globals.css` points `--font-sans` and `--font-mono` at the Geist fonts that
`app/layout.tsx` loads with `next/font`. That is the only token set outside `app/tokens.css`.

## Component rules

- **IndexTile**: label (xs, uppercase, muted), points (lg mono), change line (sm mono, colored, arrow + signed points + signed %), 36px sparkline.
- **WatchCard**: one row: ticker (mono) over name (xs muted, ellipsis), 72x28 sparkline, price over change (right-aligned mono), remove button.
- **Sparkline**: area, 1.5px line, 16% fill, no axes. Green if the last value is at or above the first, red otherwise.
- **StatTile**: label, value (lg mono), optional delta % (xs mono, colored by sign).
- **Chart**: no gridlines, no tooltip, no animation. Axis ticks 10px mono muted. Series take `--color-series-N` in order; a bar chart with `color: "sign"` uses up/down instead. Donut: ring only, names and values go in a Legend under it.
- **Legend**: 8px square swatch, name, optional % (mono muted). Same row order as its Chart so the colors match.
- **HoldingsTable**: sm text, numbers right-aligned mono, head row on surface-2, 1px row lines, symbol (mono) then name (xs muted) in the first column. Missing values show an em dash.
- **ViewSwitch**: two-segment control, selected segment on surface-2.
- **TextField / Button**: 32px high, radius-1. One primary (accent) button per group.
- **Card**: surface, border, radius-2, 12px padding, optional sm muted title.
- Components read tokens only (`var(--…)`), never hex values, and never fetch or keep data.

Do not: add shadows, gradients, emoji, or a third meaning for green/red.

## Chart library

**Recharts 3** (`recharts`), for Sparkline and Chart both. Reason: it covers
area, line, bar and donut with plain React components and no setup, works with
React 19, and takes CSS variables as colors (`stroke="var(--color-up)"`), so
charts read the tokens directly.

## Where the app differs from the draft

- Donut cards put the legend under the ring (the draft has it beside the ring).
- Bars have a value axis instead of a value label on each bar; the asset-weight bars follow the holdings order instead of sorting by weight.
- The stat tile for cash has no "% of portfolio" line, and the table has no totals row.
- The date line in the page header is not rendered.
