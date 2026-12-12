---
name: design-tokens
description: Converts an approved Claude Design export into app/tokens.css. Use when a file lands in design/approved/ or the owner says a design is approved.
---

# Design tokens (InveX)

## Export format

A Claude Design (Design canvas artifact) download is a `project/` folder:

- `canvas.json`: the index (artboard frames and order). No tokens in it.
- one `*.dc.html` per artboard (`Main.dc.html` is the dashboard). Each is a
  self-contained HTML page: `<x-dc>` markup with inline styles, then a
  `<script type="text/x-dc">` class whose `renderVals()` holds the sample data.

Claude Design has no token export. The InveX artboards therefore declare the
tokens themselves: the `<helmet><style>` of every artboard starts with one
`:root{...}` block of CSS variables, and all inline styles use `var(--…)`.
That block in `Main.dc.html` is the source of truth. Keep the blocks of the
other artboards identical to it when you change a token.

## Mapping

None needed: the variables in the design already have the final names
(`--color-*`, `--font-*`, `--font-size-*`, `--space-*`, `--radius-*`). The
conversion copies them one per line into `:root` in `app/tokens.css`.

## Steps

1. Move the download to `design/approved/` (so `design/approved/project/Main.dc.html` exists).
2. The agent's PostToolUse hook runs `scripts/tokens-on-approve.sh`, which calls
   `node scripts/tokens-from-design.mjs design/approved` when the written path
   is inside `design/approved/`. If the files were moved with `mv` or by the
   owner, no hook fires; run it by hand:
   `echo '{"tool_input":{"file_path":"design/approved/x"}}' | scripts/tokens-on-approve.sh`
   For a draft: `node scripts/tokens-from-design.mjs design/drafts`.
3. Update the tokens table in `DESIGN.md` to match.
4. If a token was renamed or removed, grep `components/catalog/` and
   `app/globals.css` for it and list every use.

The script takes `Main.dc.html` first, otherwise the first `.dc.html` with a
`:root{}` block, and fails with one line if there is none.

## Getting the download

With the claude-artifacts tools: `list_files` on the artifact, then
`read_file` with `paths` for every file under `project/`. Files under
`artifact-type/` belong to the editor, not the design; skip them.
The artifact link is at the top of `DESIGN.md`.

`read_file` with `paths` saves each file under `/tmp/claude-tool-results/…`
with a generated name; the result lists which is which. Copy them to
`design/drafts/project/` under their real names and compare `sha256sum` with
the hashes `list_files` gives.

## Changing the design (verified 2026-12-11, dark to light)

1. `get_artifact` with the link from `DESIGN.md` gives the slug (a UUID) and the
   live version. `list_files` once; if the hashes of `project/*` equal the local
   drafts, nobody edited the canvas by hand and the local copy is current.
   Read `SKILL.md` of the artifact (the Design type's own rules) before a first change.
2. Edit copies of the `.dc.html` files. A restyle is the `:root{}` block, the
   same in all three artboards; everything else reads `var(--…)`.
3. `publish_files` with the slug, `base_version`, `mode: "patch"` and one entry
   per changed file (`as: "project/Main.dc.html"`, `path`: absolute). It refuses
   files under `/tmp`: put the copies somewhere under `/home/user`. Send
   `canvas.json` only when frames move. The link stays the same. The files in
   `design/drafts/project/` can be edited and sent in place (they are under `/home/user`);
   `git checkout` them if the publish is refused.
4. Download again (above), or, if you sent the drafts in place, `list_files` and check that
   its hashes equal `sha256sum design/drafts/project/*` (`read_file` with `paths` for the four files gives the same hashes in a much shorter answer). If the `:root{}` block changed, run
   `node scripts/tokens-from-design.mjs design/drafts`. Update `DESIGN.md`.

When an artboard gets taller, change both its `h` in `canvas.json` and the `$preview` height
in its `data-props`, and check that the frame still clears its neighbours. A `{{ hole }}` is a
lookup, never an expression: what varies per item of an `<sc-for>` (first and last row, tone)
is a class name computed in `renderVals()` (`class="{{ it.row }}"`), and an optional part sits
in `<sc-if value="{{ it.flag }}">`. The syntax is in `artifact-type/reference/format.md` of the artifact.

To find how much taller an edit makes an artboard without the editor's runtime: build two static
pages in `/tmp` (old from `git show HEAD:design/drafts/project/X.dc.html`, new from the file), each
the artboard's `<helmet>` style plus the markup between `</helmet>` and `</x-dc>`, with `@font-face`
rules for Geist and Geist Mono pointing at the two `*.p.*.woff2` files in `.next/static/media/`,
and compare the root element's height in Playwright at the frame's width. `<sc-for>` lists do not
repeat in such a page, so only the difference is meaningful, and only for markup outside them
(verified 2026-12-12: the chip rows added 38px to the two dashboard artboards and 56px to the sheet).
When a frame grows, move the frame under it down by the same amount (120px between rows).

Check new colors before publishing: text, muted, up, down and accent need 4.5:1
on surface, bg and surface-2; series colors 3:1 on surface. The table of
ratios is in `DESIGN.md`.

In the app, one thing sits outside the tokens: `color-scheme` in
`app/globals.css`, which must match the theme. Components and Recharts props
are all `var(--…)`.
