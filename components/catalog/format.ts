// Number formatting shared by the catalog components.
const nf = (digits: number, sign = false) =>
  new Intl.NumberFormat("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    signDisplay: sign ? "exceptZero" : "auto",
  });

const isNum = (n: unknown): n is number => typeof n === "number";

export const num = (n: unknown, digits = 2) => (isNum(n) ? nf(digits).format(n) : "—");
export const qty = (n: unknown) => (isNum(n) ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 }).format(n) : "—");
export const signed = (n: unknown, digits = 2) => (isNum(n) ? nf(digits, true).format(n) : "—");
export const pct = (n: unknown, sign = true) => (isNum(n) ? nf(2, sign).format(n) + "%" : "—");
export const usd = (n: unknown, sign = false) =>
  isNum(n) ? (sign && n > 0 ? "+" : n < 0 ? "-" : "") + "$" + nf(2).format(Math.abs(n)) : "—";

// CSS color token for a change value.
export const tone = (n: unknown) =>
  !isNum(n) || n === 0 ? "var(--color-muted)" : n > 0 ? "var(--color-up)" : "var(--color-down)";

export const seriesColor = (i: number) => `var(--color-series-${(i % 6) + 1})`;

export const rowsOf = (v: unknown) => (Array.isArray(v) ? (v as Record<string, unknown>[]) : []);
