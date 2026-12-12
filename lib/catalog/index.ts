// InveX custom A2UI catalog (protocol v1.0): the catalog id and one schema per
// component. The React implementations are in components/catalog/.
import { z } from "zod";
import { CommonSchemas as S } from "@a2ui/web_core/v1_0";

export const CATALOG_ID = "https://invex.local/catalogs/invex/v1.json";
export const PROTOCOL_VERSION = "1.0";

// Layout

export const RowApi = {
  name: "Row",
  schema: z.object({
    children: S.ChildList,
    // Smallest width of a child before the row wraps: sm 160px, md 200px, lg 380px.
    cell: z.enum(["sm", "md", "lg"]).optional(),
  }),
};

export const ColumnApi = {
  name: "Column",
  schema: z.object({
    children: S.ChildList,
    // Inside a Row: "sidebar" is the narrow column, "fill" takes the rest.
    size: z.enum(["sidebar", "fill"]).optional(),
  }),
};

export const CardApi = {
  name: "Card",
  schema: z.object({ title: S.DynamicString.optional(), children: S.ChildList }),
};

export const TextApi = {
  name: "Text",
  schema: z.object({
    text: S.DynamicString,
    variant: z.enum(["body", "title", "heading", "note"]).optional(), // note: small and muted
  }),
};

// Shows its child only while `value` equals `equals`.
export const ShowApi = {
  name: "Show",
  schema: z.object({ value: S.DynamicString, equals: z.string(), child: S.ComponentId }),
};

// Input

export const TextFieldApi = {
  name: "TextField",
  schema: z.object({
    value: S.DynamicString, // two-way: bind it to a data-model path
    label: z.string(), // placeholder and accessible name
    mono: z.boolean().optional(),
    submit: S.Action.optional(), // runs on Enter
    disabled: S.DynamicBoolean.optional(),
  }),
};

export const ButtonApi = {
  name: "Button",
  schema: z.object({
    label: S.DynamicString,
    action: S.Action,
    // "chip" is a small pill for a suggestion, such as a sample prompt.
    variant: z.enum(["default", "primary", "chip"]).optional(),
    disabled: S.DynamicBoolean.optional(),
  }),
};

export const SelectApi = {
  name: "Select",
  schema: z.object({
    value: S.DynamicString, // two-way: bind it to a data-model path
    label: z.string(), // accessible name
    options: z.array(z.object({ value: z.string(), label: z.string() })),
    disabled: S.DynamicBoolean.optional(),
  }),
};

// A spinner and a line of text while `active` is true; nothing otherwise.
export const LoaderApi = {
  name: "Loader",
  schema: z.object({ text: S.DynamicString, active: S.DynamicBoolean }),
};

export const ViewSwitchApi = {
  name: "ViewSwitch",
  schema: z.object({ value: S.DynamicString }), // "charts" | "table", two-way
};

// Market

export const SparklineApi = {
  name: "Sparkline",
  schema: z.object({ values: S.DynamicValue }), // number[]
};

export const IndexTileApi = {
  name: "IndexTile",
  schema: z.object({
    name: S.DynamicString,
    points: S.DynamicNumber,
    change: S.DynamicNumber,
    changePct: S.DynamicNumber,
    day: S.DynamicValue, // number[]
  }),
};

export const WatchCardApi = {
  name: "WatchCard",
  schema: z.object({
    ticker: S.DynamicString,
    name: S.DynamicString,
    price: S.DynamicNumber,
    change: S.DynamicNumber,
    changePct: S.DynamicNumber,
    day: S.DynamicValue, // number[]
    remove: S.Action,
  }),
};

// Portfolio

export const StatTileApi = {
  name: "StatTile",
  schema: z.object({
    label: S.DynamicString,
    value: S.DynamicNumber,
    format: z.enum(["currency", "signedCurrency"]).optional(),
    deltaPct: S.DynamicNumber.optional(),
  }),
};

export const ChartApi = {
  name: "Chart",
  schema: z.object({
    type: z.enum(["line", "bar", "donut"]),
    data: S.DynamicValue, // array of row objects
    x: z.string(), // row field holding the category (donut: the slice name)
    y: z.string(), // row field holding the number; rows without one are skipped
    series: z.string().optional(), // row field that splits rows into series
    color: z.enum(["series", "sign"]).optional(), // bar only: "sign" = green/red by sign
  }),
};

export const LegendApi = {
  name: "Legend",
  schema: z.object({
    data: S.DynamicValue, // array of row objects, in the Chart's order
    label: z.string(), // row field holding the name
    value: z.string().optional(), // row field holding a percentage
  }),
};

export const HoldingsTableApi = {
  name: "HoldingsTable",
  // Rows: { symbol, name, price, quantity, pe?, dayChangePct, gain, value, weightPct }
  schema: z.object({ rows: S.DynamicValue }),
};

// AI insights

// One line of links, one per source. Sources: { title, publisher, url }[]
export const SourceLinksApi = {
  name: "SourceLinks",
  schema: z.object({ sources: S.DynamicValue }),
};

// Items: { heading, meta?, tone?: "up" | "down", text, sources }[]
export const InsightListApi = {
  name: "InsightList",
  schema: z.object({ items: S.DynamicValue }),
};
