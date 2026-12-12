// Turns a "derive" line from Claude into numbers. Claude picks the rows; the server does the math.
export type Row = Record<string, string | number | undefined>;

export type DeriveSpec = {
  path: string; // where the result goes, under /gen/
  where?: Record<string, (string | number)[]>; // keep rows whose field is one of these values
  groupBy?: "type" | "assetClass";
  sortBy?: string; // a numeric field
  order?: "asc" | "desc";
  limit?: number;
};

const round = (n: number) => Math.round(n * 100) / 100;
const sum = (rows: Row[], field: string) => rows.reduce((a, r) => a + Number(r[field] ?? 0), 0);
const totals = (rows: Row[]) => ({
  value: round(sum(rows, "value")),
  // No row with a gain (cash only): no gain, rather than a zero.
  gain: rows.some((r) => r.gain !== undefined) ? round(sum(rows, "gain")) : undefined,
  dayChange: round(sum(rows, "dayChange")),
  weightPct: round(sum(rows, "weightPct")),
});

export function derive(holdings: Row[], spec: DeriveSpec) {
  const picked = holdings.filter((h) =>
    Object.entries(spec.where ?? {}).every(([field, allowed]) => allowed.includes(h[field]!)),
  );
  const total = totals(picked);

  let rows: Row[] = picked;
  if (spec.groupBy) {
    const key = spec.groupBy;
    rows = [...new Set(picked.map((r) => r[key]))].map((name) => {
      const group = totals(picked.filter((r) => r[key] === name));
      return { name, ...group, pct: round((group.value / total.value) * 100) };
    });
  }
  if (spec.sortBy) {
    const field = spec.sortBy;
    const direction = spec.order === "asc" ? 1 : -1;
    // Rows without the field (no gain for cash; no ytdPct for a bond) are left out.
    rows = rows.filter((r) => r[field] !== undefined).sort((a, b) => (Number(a[field]) - Number(b[field])) * direction);
  }
  return { rows: rows.slice(0, spec.limit ?? rows.length), total };
}
