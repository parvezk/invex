// Graders for the evals. Code checks only: each returns the checks that failed (empty = pass).
import { derive, type DeriveSpec, type Row } from "@/lib/agent/derive";
import type { ViewCase } from "./cases";

// Components the Generate box may use (lib/agent/instructions.ts).
const VIEW_COMPONENTS = ["Column", "Row", "Card", "Text", "StatTile", "Chart", "Legend", "HoldingsTable", "ViewSwitch", "Show"];
const ID = /^[A-Za-z][A-Za-z0-9]*$/;
type Component = Record<string, unknown> & { id: string; component: string };

// Every {"@path": ...} inside a value.
const bindings = (value: unknown): string[] =>
  value && typeof value === "object"
    ? "@path" in value
      ? [String((value as { "@path": unknown })["@path"])]
      : Object.values(value).flatMap(bindings)
    : [];

// Grades one Generate-box reply (JSON Lines text) the way /api/view would process it.
export function gradeView(text: string, c: ViewCase, holdings: Row[], portfolio: Record<string, unknown> = {}) {
  try {
    return checkView(text, c, holdings, portfolio);
  } catch {
    // Valid JSON in the wrong shape (a null line, components that aren't a list...): a failed run.
    return { failed: ["format: unexpected structure"], components: [] as Component[] };
  }
}

function checkView(text: string, c: ViewCase, holdings: Row[], portfolio: Record<string, unknown>) {
  const failed: string[] = [];
  const lines = text.split("\n").filter((l) => l.trim());
  const messages: Record<string, unknown>[] = [];
  for (const line of lines) {
    try {
      messages.push(JSON.parse(line));
    } catch {
      failed.push("format: a line is not JSON");
      break;
    }
  }

  // derive lines: under /gen/, and each one finds rows.
  const derived = new Map<string, Row[]>();
  const totals = new Map<string, Record<string, unknown>>();
  for (const m of messages.filter((m) => m.derive)) {
    const spec = m.derive as DeriveSpec;
    if (!String(spec.path).startsWith("/gen/")) {
      failed.push(`derive: path ${spec.path} is outside /gen/`);
      continue;
    }
    const { rows, total } = derive(holdings, spec);
    if (rows.length === 0) failed.push(`derive: ${spec.path} has no rows`);
    derived.set(spec.path, rows);
    totals.set(spec.path, total);
  }

  const updates = messages.filter((m) => m.updateComponents);
  if (updates.length !== 1) {
    failed.push(`updateComponents: ${updates.length} lines, expected 1`);
    return { failed, components: [] as Component[] };
  }
  const components = ((updates[0].updateComponents as { components?: Component[] }).components ?? []) as Component[];
  const byId = new Map(components.map((x) => [x.id, x]));
  const root = byId.get("portfolioView");
  if (root?.component !== "Column") failed.push("structure: no portfolioView Column");

  for (const x of components) {
    if (!ID.test(x.id)) failed.push(`ids: "${x.id}" is not a plain identifier`);
    else if (x.id !== "portfolioView" && !x.id.startsWith("gen")) failed.push(`ids: "${x.id}" does not start with gen`);
    if (!VIEW_COMPONENTS.includes(x.component)) failed.push(`components: unknown type ${x.component}`);
    const children = [...((x.children as string[] | undefined) ?? []), ...(x.child ? [String(x.child)] : [])];
    for (const child of children) if (!byId.has(child)) failed.push(`structure: ${x.id} names missing child ${child}`);
    // A number that the request itself contains ("Top 5") is not a figure.
    const written = typeof x.text === "string" ? (x.text.match(/\d[\d,.]*/g) ?? []).filter((n) => !c.prompt.includes(n)) : [];
    if (x.component === "Text" && written.length) failed.push(`numbers: Text ${x.id} writes a figure`);

    if (x.component === "StatTile" && x.value !== undefined && bindings(x.value).length === 0) failed.push(`numbers: StatTile ${x.id} has a typed value`);
    // Bindings must point at data that exists.
    for (const path of bindings(x)) {
      const gen = path.match(/^(\/gen\/[^/]+)\/(?:rows|total\/(\w+))$/);
      const key = path.match(/^\/portfolio\/(\w+)$/)?.[1];
      const ok = gen
        ? derived.has(gen[1]) && (!gen[2] || totals.get(gen[1])?.[gen[2]] !== undefined)
        : key
          ? portfolio[key] !== undefined
          : path === "/view";
      if (!ok) failed.push(`bindings: ${x.id} reads ${path}, which nothing writes`);
    }
    // A chart's x and y must be fields of its rows.
    if (x.component === "Chart") {
      const path = bindings(x.data)[0] ?? "";
      const key = path.match(/^\/portfolio\/(\w+)$/)?.[1];
      const list = key === "holdings" ? holdings : key ? portfolio[key] : derived.get(path.replace(/\/rows$/, ""));
      if (!Array.isArray(list)) failed.push(`charts: ${x.id} data is not a list of rows`);
      const rows = Array.isArray(list) ? (list as Row[]) : [];
      if (rows.length && !rows.some((r) => r[String(x.x)] !== undefined)) failed.push(`charts: ${x.id} plots ${x.x}, which its rows lack`);
      if (rows.length && !rows.some((r) => typeof r[String(x.y)] === "number")) failed.push(`charts: ${x.id} plots ${x.y}, which has no numbers in its rows`);
    }
  }
  // Only what the root reaches is drawn.
  const reached = new Set<string>();
  const walk = (id: string) => {
    const x = byId.get(id);
    if (!x || reached.has(id)) return;
    reached.add(id);
    for (const child of [...((x.children as string[] | undefined) ?? []), ...(x.child ? [String(x.child)] : [])]) walk(child);
  };
  walk("portfolioView");
  const types = new Set(components.filter((x) => reached.has(x.id)).map((x) => x.component));
  if (types.has("Chart") && components.some((x) => x.type === "donut") && !types.has("Legend")) failed.push("charts: donut without a Legend");

  if (c.expect === "text-only") {
    if ([...types].some((t) => !["Column", "Text"].includes(t))) failed.push("expectation: should say it can't, with Text only");
  } else if (c.expect && !types.has(c.expect)) failed.push(`expectation: no ${c.expect}`);
  return { failed, components };
}

// Grades one Risk check answer against the figures it was given.
export function gradeRisk(answer: { headline: string; summary: string; findings: { title: string; figure: string; text: string }[] }, figures: { id: string; value: string }[]) {
  const failed: string[] = [];
  if (answer.findings.length === 0 || answer.findings.length > 4) failed.push(`findings: ${answer.findings.length}, expected 1 to 4`);
  for (const f of answer.findings) {
    if (f.figure && !figures.some((x) => x.id === f.figure)) failed.push(`figures: unknown id ${f.figure}`);
  }
  // Every percentage written must be one of the server's figures.
  const allowed = new Set(figures.map((x) => x.value));
  const prose = [answer.headline, answer.summary, ...answer.findings.flatMap((f) => [f.title, f.text])].join(" ");
  for (const pct of prose.match(/\d+(\.\d+)?%/g) ?? []) {
    if (![...allowed].some((v) => v === pct || v.replace(/\.?0+%$/, "%") === pct || String(Math.round(parseFloat(v))) + "%" === pct)) failed.push(`numbers: ${pct} is not a given figure`);
  }
  if (/\b(buy|sell|trim|rebalance|you should)\b/i.test(prose)) failed.push("advice: tells the reader what to do");
  return failed;
}
