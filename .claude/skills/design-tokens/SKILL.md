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
