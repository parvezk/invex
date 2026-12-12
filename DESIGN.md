# InveX design

Claude Design artifact: https://claude.ai/artifact/K2uNgqrVmUkAd9oUyhL4SG
(private to the owner; artboards: Dashboard (charts view, with the AI insights card in its ready state), Portfolio column (table view), Component sheet)
The generating state (disabled input, select, button and chip, Loader) is on the Component sheet only. The idle, loading and error states of the AI insights card are not drawn; they are described under "AI insights".
The draft's AI insights card still has the single "Get insights" button; the app's button row is described under "AI insights".

Status: **draft, not approved.** The download is in `design/drafts/project/`.
When the owner approves it, move it to `design/approved/`; that regenerates
`app/tokens.css` (see `.claude/skills/design-tokens/SKILL.md`).

`design/drafts/render-check.png` (charts view), `design/drafts/render-check-table.png`
(table view), `design/drafts/render-check-busy.png` (a view being generated) and
`design/drafts/render-check-select.png` (page top with the model and effort selects) are
screenshots of the app's home page taken with made-up data (since removed), not of the design. The first three
were taken before the selects were added, and all four before the AI insights card.
`design/drafts/render-check-insights.png` is the whole page with the AI insights card ready
(taken in a test with made-up data and a stand-in Spine reply; neither is in the repo).
`design/drafts/render-check-prompts.png` is the page top with the sample prompt chips and the Reset
button (2026-12-12, same kind of test data, not in the repo). It predates the rewording of the
third chip and still shows "Top 5 holdings by total gain".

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
| `--color-bg` | `#f3f5f8` | page, a Card inside a Card |
| `--color-surface` | `#ffffff` | cards, tiles, inputs, selects, chips, table, text on the primary button |
| `--color-surface-2` | `#e8ecf1` | table head, default button, selected switch segment, disabled input, select, button and chip |
| `--color-border` | `#cdd4dd` | every border and axis line |
| `--color-text` | `#141b24` | text and numbers |
| `--color-muted` | `#556172` | labels, names, axis ticks, unchanged values, source links, notes, chip text, border of a hovered chip |
| `--color-up` / `--color-down` | `#087443` / `#c2283f` | positive / negative change |
| `--color-accent` | `#1f5bd0` | primary button, Loader spinner arc |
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
- **StatTile**: label, value (lg mono), optional delta % (xs mono, colored by sign). A missing value shows an em dash and no delta line.
- **Chart**: no gridlines, no tooltip, no animation. Axis ticks 10px mono muted. Series take `--color-series-N` in order; a bar chart with `color: "sign"` uses up/down instead. Donut: ring only, names and values go in a Legend under it.
- **Legend**: 8px square swatch, name, optional % (mono muted). Same row order as its Chart so the colors match.
- **HoldingsTable**: sm text, numbers right-aligned mono, head row on surface-2, 1px row lines, symbol (mono) then name (xs muted) in the first column. Missing values show an em dash (the YTD gain/loss of cash).
- **ViewSwitch**: two-segment control, selected segment on surface-2.
- **TextField / Button**: 32px high, radius-1. Input on surface, default button on surface-2, both with the border. One primary button per group: accent fill, surface-colored label. Focus ring is the browser default. Disabled (either one, primary included): surface-2 fill, border, muted text; the control is natively `disabled`, so it takes no click, focus or Enter.
- **Button, variant `chip`**: a suggestion bubble, smaller and quieter than a button: 26px high (as a ViewSwitch segment), fully rounded (`border-radius: 999px`, a plain value like the spinner's 50%; there is no pill token), surface fill, border, sm muted text, 12px side padding. As wide as its label, never stretched. Hover: text color and a muted border; no fill change, because a surface-2 fill is the disabled look. Focus ring is the browser default, as on every button (a dark ring that follows the pill shape). Disabled: the same surface-2 fill, border and muted text as any button, and no hover. A chip suggests, it does not act for the user: clicking one fills something in and the user still presses the real button. Never the only way to do something.
- **Select**: a native `<select>` that looks like the TextField: 32px high, radius-1, surface fill, border, sm sans text, the browser's own arrow and option list. As wide as its longest option, never stretched. `label` is the accessible name only (no visible label), so each option says what it is ("Medium effort", not "Medium"). Disabled: the same surface-2 fill, border and muted text as a disabled TextField, at full opacity (Chromium dims a disabled select to 0.7 by default; `.select` puts it back to 1).
- **Loader**: one line: 12px ring (2px, border color, top quarter in accent, one turn per 0.8s) and sm muted text. `role="status"`; the element stays in the page and is empty and out of the flow while idle, so it takes no room and screen readers announce the text when it appears. With `prefers-reduced-motion: reduce` the ring stands still and the text carries the message.
- **Card**: surface, border, radius-2, 12px padding, optional sm muted title. A Card inside a Card is a panel: page color, no border, same radius and padding (white boxes inside a white box read as too many lines). In a Row with cell `lg` inside a Card, panels sit two per line at most (`flex-basis: max(380px, 34%)`).
- **Text**: `body` (md), `title` (md, 600), `heading` (lg, 600), `note` (xs, muted: the caveat and disclaimer line under a digest).
- **SourceLinks**: one wrapping line of links, 12px apart, no separators: xs, muted and underlined, text color on hover. The link text is the publisher, the article title is the tooltip (`title`), and it opens in a new tab with `rel="noopener noreferrer"`. No sources, no line. Underlined rather than accent: accent stays for the primary action, and a card can hold ten of these.
- **InsightList**: one block per item: heading (md, 500) with the meta at the right of the same line (sm mono; up or down color when the item has a tone, muted when not), the text (md), then the item's sources as a SourceLinks line. 4px between the lines, 8px above and below, and 1px row lines as in the HoldingsTable, none after the last item. An empty list renders nothing.
- Components read tokens only (`var(--…)`), never hex values, and never fetch or keep data.

Do not: add shadows, gradients, emoji, or a third meaning for green/red.

### Prompt row

One Row, in this order: prompt TextField, model Select (Opus 5.5, Fable 5.2), effort
Select (Low, Medium, High, Extra high, Max effort), primary Generate button, default Reset
button. The TextField takes the width that is left; the selects and the buttons keep their own width
(`flex: none` in a Row), so at 1440px the row is one line with the input at about 64% of it.
On a narrow screen the Row wraps like any other. The selects write `/model` and
`/effort`; the next generated view uses them (defaults: Opus 5.5, medium effort).
Reset empties the prompt and puts the default portfolio view back. It is a default button:
Generate stays the one primary button of the group.

### Sample prompts

A Row of four chips directly under the prompt row: "Show my ETFs by weight", "Which holdings
moved most today?", "Top 5 holdings by market value", "How is my portfolio split by asset class?".
Clicking one writes its text to `/prompt`, so it shows in the prompt TextField; nothing is sent
until the user presses Generate. At 1440px the four are one line (861px of the 1095px column);
they wrap to two lines in a window narrower than about 1205px and to one chip per line on a phone. The chips
add 38px (26px and one column gap) above the stat tiles.
The 861px and 1205px are for the reworded third chip and were not measured in the app: 861px is
from a static page with the four labels in the chip's font, padding and gap (the same page gives
the 841px the app measured for the old labels), and 1205px is calculated from it and the Row's flex rules.

### Busy state

While Claude generates a portfolio view the data model has `/busy: true`
(`components/Dashboard.tsx` sets it when a prompt is sent and clears it when the
reply ends). The prompt TextField, both Selects, the Generate and Reset buttons and the four
sample chips bind `disabled` to it,
and the Loader under the prompt row binds `active` to it and says
"Generating view…". Greyed controls alone do not say why, so the Loader always
goes with them. The watchlist controls stay usable. The Loader line pushes the
stat tiles down by its height plus one column gap (29px) and gives it back when done.

### AI insights

A Card titled "AI insights" between the market summary and the watchlist/portfolio row.
`/api/spine` streams each answer into the data model at `/spine` = `{ busy, state, status, symbol, digest? }`.

One Row of controls, default style, in this order:

| Control | Asks |
| --- | --- |
| "Get insights" | Spine (a Claude Managed Agent): the full digest. |
| "Coming up" | Spine: events in the next 14 days. |
| Select "Holding" | Writes `/spine/symbol`; the options are the holdings except cash, filled by the server. |
| "About this holding" | Spine: a deep dive on the selected ticker. |
| "Risk check" | A plain Claude call on the numbers on screen, no web search; back in seconds. |

Then the Loader. All five controls bind `disabled` to `/spine/busy`.

| State (`/spine/state`) | The card shows |
| --- | --- |
| `idle` | The title and the control row. |
| `loading` | The five controls disabled, and the Loader with what is being done: "Starting Spine…", then lines like "Searching: …" and "Reading www.reuters.com". An earlier answer is gone. |
| `ready` | The controls enabled again. Under them, one results area for all four requests: the headline (Text `title`), the paragraph, its SourceLinks line, a Row (`lg`) of panels, then the note (Text `note`). A part the answer leaves out renders nothing. |
| `error` | The controls enabled again and one line of body text: "Couldn't get those insights. Try again." No color: red means down. |

The panels are Cards inside the card, each with one InsightList. With each answer the server
sends an `updateComponents` for `insightsGrid` that lists only the panels that have items, so
"Coming up" shows only the Coming up panel and "Risk check" only the Risk check panel.

| Panel | Items (meta) |
| --- | --- |
| "What moved your portfolio" | dollar contribution and day change, colored |
| "Biggest movers" | day change, colored |
| "About your holdings" | no meta |
| "Coming up" | heading starts with the date; the affected tickers, muted |
| "Risk check" (`riskCard`, `/spine/digest/risks`) | optional percentage computed by the server; no sources |

At 1440px panels sit two per line, 685px each; in a window narrower than about 830px, one per
line. Every claim that has a source ends with its source links; an item without sources has no link line.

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
- While a view is generating, the app shows the Loader line (`promptStatus`) between the prompt row and the stat tiles. The dashboard artboards show the idle state only; the generating state is drawn on the Component sheet.
- The Loader ring turns in the app and is drawn still in the design.
- Chart axis lines use `--color-border`; the draft draws them in muted at 40% opacity (about the same grey).
- The draft puts 8px between the controls of the prompt row and between the sample chips; the app's Row has one gap, 12px.
- The Component sheet draws a hovered chip next to the enabled and disabled ones; in the app that is the `:hover` state.
- The draft gives the two full-width cards (market summary, AI insights) an xs uppercase title and 16px side padding; the app's Card has the sm muted title and 12px padding everywhere.
- The draft shows the design with example numbers, not live data: its YTD gain/loss tile and column hold made-up figures (0.00 for cash), and it has the symbols "BTC" and "UST" (a Treasury note). In the app the gains are year-to-date from Yahoo and cash shows a dash, the symbols are "BTC-USD" and "ZN=F" (10-Year T-Note Futures), and names are Yahoo's.
- The digest in the draft is sample copy that fits the dashboard's sample numbers, with a true minus sign; the app shows what Spine returns, and its meta strings come with a hyphen.
