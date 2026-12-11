---
name: design-tokens
description: Converts an approved Claude Design export into app/tokens.css. Use when a file lands in design/approved/ or the owner says a design is approved.
---

# Design tokens (InveX)

Starter file. Fill in the export format after the first real export arrives.

1. Read the newest file in `design/approved/`.
2. Extract color, type, spacing and radius values.
3. Write them to `app/tokens.css` as CSS variables under `:root`, named
   `--color-*`, `--font-*`, `--space-*`, `--radius-*`.
4. Update the tokens section of `DESIGN.md` to match.
5. List any component that used a token you renamed or removed.

Record here, once known: the export file format, and the mapping from its
field names to token names.
