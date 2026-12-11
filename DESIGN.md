# InveX design

Claude Design artifact: https://claude.ai/artifact/K2uNgqrVmUkAd9oUyhL4SG
(private to the owner; artboards: Dashboard (charts view), Portfolio column (table view), Component sheet)

Status: **draft, not approved.** The download is in `design/drafts/project/`.
When the owner approves it, move it to `design/approved/`; that regenerates
`app/tokens.css` (see `.claude/skills/design-tokens/SKILL.md`).

`design/drafts/render-check.png` (charts view) and `design/drafts/render-check-table.png`
(table view) are screenshots of the app's home page with sample data, not of the design.

## Look

Light, dense, finance-terminal. Cool grey page, white cards with 1px borders,
no shadows, no gradients. Sans for labels and copy, monospace with tabular
figures for every number. Green and red mean up and down and nothing else, and
a change always carries a sign (and an arrow on index tiles) so it does not
rely on color alone.

One theme only (the owner asked for light, 2026-12-11; the first draft was
dark). `app/globals.css` sets `color-scheme: light` and has no
`prefers-color-scheme` rule, so a device in dark mode gets the same page.

## Tokens

Source: the `:root{}` block in the `<helmet>` of `Main.dc.html`. Copy: `app/tokens.css` (generated).

| Token | Value | Use |
| --- | --- | --- |
| `--color-bg` | `#f3f5f8` | page |
| `--color-surface` | `#ffffff` | cards, tiles, inputs, table, text on the primary button |
| `--color-surface-2` | `#e8ecf1` | table head, default button, selected switch segment |
| `--color-border` | `#cdd4dd` | every border and axis line |
| `--color-text` | `#141b24` | text and numbers |
| `--color-muted` | `#556172` | labels, names, axis ticks, unchanged values |
| `--color-up` / `--color-down` | `#087443` / `#c2283f` | positive / negative change |
| `--color-accent` | `#1f5bd0` | primary button |
| `--color-series-1` … `-6` | `#2563d9 #c27803 #0b877d #7b4fd3 #d2552a #7d8a9c` | chart series and legend swatches, in data order |
| `--font-sans` | Geist | labels, copy |
| `--font-mono` | Geist Mono | numbers, tickers |
| `--font-size-xs` / `sm` / `md` / `lg` | 11 / 12 / 13 / 18 px | labels / table and controls / body / headline numbers |
| `--space-1` … `-5` | 4 / 8 / 12 / 16 / 24 px | gaps and padding |
| `--radius-1` / `-2` | 4 / 6 px | controls / cards |

`app/globals.css` points `--font-sans` and `--font-mono` at the Geist fonts that
`app/layout.tsx` loads with `next/font`. That is the only token set outside `app/tokens.css`.

### Contrast (WCAG 2.1 ratios, computed from the token values)

| Color | on surface | on bg | on surface-2 |
| --- | --- | --- | --- |
| text | 17.3 | 15.9 | 14.6 |
| muted | 6.3 | 5.8 | 5.3 |
| up | 5.9 | 5.4 | 4.9 |
| down | 5.7 | 5.2 | 4.8 |
| accent | 6.1 | 5.5 | 5.1 |

Text needs 4.5 (AA); all of the above pass on all three backgrounds. Text on the
primary button (surface on accent) is 6.1. Series colors are fills, not text,
and need 3.0 against the card: 5.4 / 3.5 / 4.4 / 5.4 / 4.1 / 3.5 on surface.
The border is decorative (1.5 on surface); an input is told apart by its white
fill and border together, which is below the 3.0 that AA asks of a control's
boundary. Raise `--color-border` or add a stronger input border if that matters.

## Component rules

- **IndexTile**: label (xs, uppercase, muted), points (lg mono), change line (sm mono, colored, arrow + signed points + signed %), 36px sparkline.
- **WatchCard**: one row: ticker (mono) over name (xs muted, ellipsis), 72x28 sparkline, price over change (right-aligned mono), remove button.
- **Sparkline**: area, 1.5px line, 16% fill, no axes. Green if the last value is at or above the first, red otherwise.
- **StatTile**: label, value (lg mono), optional delta % (xs mono, colored by sign).
- **Chart**: no gridlines, no tooltip, no animation. Axis ticks 10px mono muted. Series take `--color-series-N` in order; a bar chart with `color: "sign"` uses up/down instead. Donut: ring only, names and values go in a Legend under it.
- **Legend**: 8px square swatch, name, optional % (mono muted). Same row order as its Chart so the colors match.
- **HoldingsTable**: sm text, numbers right-aligned mono, head row on surface-2, 1px row lines, symbol (mono) then name (xs muted) in the first column. Missing values show an em dash.
- **ViewSwitch**: two-segment control, selected segment on surface-2.
- **TextField / Button**: 32px high, radius-1. Input on surface, default button on surface-2, both with the border. One primary button per group: accent fill, surface-colored label. Focus ring is the browser default.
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
- The app has a status line (`promptStatus` Text) between the prompt row and the stat tiles; the draft has none.
- Chart axis lines use `--color-border`; the draft draws them in muted at 40% opacity (about the same grey).
