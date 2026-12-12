---
name: a2ui-custom-catalog
description: How custom catalogs work in the A2UI version installed in this repo. Use when adding or changing a catalog component or its schema.
---

# A2UI custom catalog (InveX)

Verified on 2026-12-11 against `@a2ui/react` 0.17.0, `@a2ui/web_core` 0.17.0,
`zod` 3.25, React 19.3, Next 16.5, by building the catalog and rendering
the home page layout in headless Chromium. Sources: the two packages'
READMEs and `.d.ts` files in `node_modules`.

## Version

InveX uses protocol **v1.0** (`"version": "1.0"` on every message). The
installed renderer handles v0.9, v0.9.1 and v1.0 from the package root;
`@a2ui/react/v0_9` only re-exports the root and `@a2ui/react/v0_8` is the
deprecated renderer. v1.0 differs from v0.9 in spelling: bindings are
`{"@path": "..."}` and function calls `{"@call": "..."}`.

## Imports

```ts
import { A2uiSurface, createComponentImplementation, type ReactComponentImplementation } from "@a2ui/react";
import { Catalog, MessageProcessor, type ActionPayload, type ProcessableMessagePayload } from "@a2ui/web_core";
import { CommonSchemas } from "@a2ui/web_core/v1_0"; // schema building blocks for v1.0
```

## Where things are

- `lib/catalog/index.ts`: `CATALOG_ID`, `PROTOCOL_VERSION`, and one `XxxApi = { name, schema }` per component (zod).
- `components/catalog/Xxx.tsx`: `createComponentImplementation(XxxApi, ({ props, buildChild }) => …)`.
- `components/catalog/index.ts`: `invexCatalog = new Catalog<ReactComponentImplementation>(CATALOG_ID, "1.0", [ …implementations ])`.
- `components/Dashboard.tsx`: the processor, the action handler and `<A2uiSurface>`.
- `lib/layout/dashboard.json`: the layout messages (createSurface, updateComponents) the home page renders; data always comes from live quotes, never a fixture.

## Schema building blocks (`CommonSchemas`)

| In the schema | In a message | `props.x` in the component |
| --- | --- | --- |
| `DynamicString` / `DynamicNumber` / `DynamicBoolean` | literal or `{"@path": "/a/b"}` | the value, plus `props.setX(value)` which writes to the bound path |
| `DynamicValue` | literal or `{"@path": …}` | whatever the model holds (arrays, objects); typed `unknown`-ish, so check it |
| `Action` | `{"event": {"name": "…", "context": {"k": {"@path": "…"}}}}` | `() => Promise<void>`; calling it resolves the context and calls the processor's action handler |
| `ComponentId` | `"someId"` | the id; render with `buildChild(id)` |
| `ChildList` | `["a", "b"]` or `{"componentId": "tpl", "path": "/list"}` | `(string \| { id, basePath })[]`; render each with `buildChild(id)` or `buildChild(id, basePath)` (see `components/catalog/children.ts`) |
| plain `z.string()`, `z.enum()`, `z.array(z.object({…}))` … | literal only | the literal, typed from the schema (Select `options`) |

Paths: a leading `/` is absolute. Inside a template instance a path without a
leading slash (`"@path": "ticker"`) is relative to that list item, in bindings
and in action context alike.

Use the optional schema as is (`CommonSchemas.DynamicNumber.optional()`); a
missing value arrives as `undefined`.

## Minimal example (StatTile)

```ts
// lib/catalog/index.ts
export const StatTileApi = {
  name: "StatTile",
  schema: z.object({
    label: CommonSchemas.DynamicString,
    value: CommonSchemas.DynamicNumber,
    deltaPct: CommonSchemas.DynamicNumber.optional(),
  }),
};
```

```tsx
// components/catalog/StatTile.tsx
export const StatTile = createComponentImplementation(StatTileApi, ({ props }) => (
  <div>
    <div>{props.label}</div>
    <div>{props.value}</div>
    {props.deltaPct !== undefined && <div>{props.deltaPct}%</div>}
  </div>
));
```

```json
[
  { "version": "1.0", "createSurface": { "surfaceId": "s", "catalogId": "https://invex.local/catalogs/invex/v1.json" } },
  { "version": "1.0", "updateComponents": { "surfaceId": "s", "components": [
    { "id": "root", "component": "StatTile", "label": "Cash", "value": { "@path": "/cash" } }
  ] } },
  { "version": "1.0", "updateDataModel": { "surfaceId": "s", "path": "/", "value": { "cash": 4200 } } }
]
```

The component list is flat; the tree starts at the component whose id is
`root`. A component's properties sit beside `id` and `component`, not under a
`properties` key.

## Rendering and updating

```tsx
const processor = new MessageProcessor<ReactComponentImplementation>([invexCatalog], onAction);
processor.processMessages(messages as ProcessableMessagePayload); // one message or an array
const surface = processor.getSurface("s");
return surface ? <A2uiSurface surface={surface} /> : null;
```

- A later update is one more message: `processor.processMessages({ version: "1.0", updateDataModel: { surfaceId, path: "/watchlist", value } })`. Bound components re-render by themselves. `updateComponents` with an existing id replaces that component.
- Read the model with `processor.getSurface(id)!.dataModel.get("/path")`.
- `onAction(action: ActionPayload)` gets `{ name, surfaceId, sourceComponentId, context, timestamp }` with `context` already resolved.
- Two-way: `props.setValue(v)` on a `DynamicString` bound to `/view` writes `/view`; every other component bound to it updates. ViewSwitch, TextField and Select (a controlled native `<select>`) work this way, with no action involved.
- Surfaces created after first render need `processor.onSurfaceCreated(...)`; the dashboard creates its one surface before rendering, so it does not subscribe.

## Things to know

- Every component renders inside a host element `<a2ui-react-<name> style="display: contents">`. A container's layout children are therefore its grandchildren: see the `.row > * > *` rules in `components/catalog/catalog.module.css`.
- The surface is loaded with `next/dynamic` and `ssr: false` (`components/DashboardLoader.tsx`). Recharts needs the DOM; whether `@a2ui/react` 0.17 renders on the server was not tested (0.16.1 fixed the `HTMLElement is not defined` import error).
- There is no conditional rendering in the protocol, so the catalog has `Show` (`value`, `equals`, `child`).
- A `DynamicBoolean.optional()` prop arrives as `boolean | undefined` and goes straight onto a DOM attribute (`disabled={props.disabled}`). Bound to `/busy` it follows every `updateDataModel` (TextField, Select, Button and Loader, verified in Chromium 2026-12-12).
- A Row stretches every child (`flex: 1 1 …`). A control that should keep its own width opts out by class: `.row > * > .button, .row > * > .select { flex: none; }`.
- A Button variant is one class, looked up in the `variants` map in `components/catalog/Button.tsx` (`default`, `primary`, `chip`). A new variant is: the enum in `ButtonApi`, one entry in the map, one rule in the CSS before the `:disabled` rule (so that disabled wins over the variant and its hover).
- A literal in an action's context (`"context": {"prompt": "Show my ETFs by weight"}`) arrives in `action.context` as that string, the same as a bound value (`prompt.fill`, verified in Chromium 2026-12-12).
- SVG presentation attributes accept `var(--token)`, so Recharts colors are token references.
- A binding to a path that does not exist arrives as `undefined` and nothing throws (`/spine/digest/...` before a digest, verified 2026-12-12). List components pass the value through `rowsOf()`, which turns anything that is not an array into `[]`.
- A component that returns `null` leaves only its `display: contents` host: no box and no gap in a flex parent (Show while hidden, InsightList and SourceLinks when empty).
- Two catalog components that share markup share a plain React component: `Sources` in `components/catalog/SourceLinks.tsx` is used by SourceLinks and by InsightList.
- Not tried: catalog functions (`createFunctionImplementation`), `checks` validation, `Catalog.toJson()` (a JSON document of the catalog, likely useful for the system prompt), `allowedParents`/`allowedChildren`, what an invalid message does (the processor validates strictly by default and has `processMessagesWithErrors`).

## Component ids

Ids must be valid identifiers: letters, digits and underscores only. An id with a hyphen (`gen-chart`) is rejected by the processor with "must be a valid UAX #31 identifier". Use `genChart`.
