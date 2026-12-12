// Turns Spine's digest (the JSON shape in managed-agents/spine/system-prompt.md)
// into what the dashboard's insight components bind to.

type Source = { id: number; title: string; publisher: string; url: string };
type Digest = {
  headline: string;
  session: string;
  marketBackdrop: string;
  backdropSourceIds?: number[];
  returnDrivers: { symbol: string; name: string; dayChangePct: number | null; contributionUsd: number | null; why: string; sourceIds: number[] }[];
  topMovers: { symbol: string; name: string; dayChangePct: number | null; why: string; sourceIds: number[] }[];
  holdingInsights: { symbol: string; name: string; summary: string; sourceIds: number[] }[];
  upcomingEvents: { date: string; title: string; affects: string[]; whyItMatters: string; sourceIds: number[] }[];
  sources: Source[];
  caveats: string[];
  disclaimer: string;
};

// Spine sends null for a number it does not have: show that, never a zero.
const pct = (n: number | null) => (n === null ? "n/a" : `${n >= 0 ? "+" : "-"}${Math.abs(n).toFixed(2)}%`);
const usd = (n: number | null) =>
  n === null
    ? "n/a"
    : `${n >= 0 ? "+" : "-"}$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const tone = (n: number | null) => (n === null ? undefined : n >= 0 ? "up" : "down");
const day = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function toInsights(d: Digest) {
  // Links reach us from the web through the model, so only plain web addresses become links.
  const sources = (ids: number[] = []) =>
    d.sources
      .filter((s) => ids.includes(s.id) && (s.url.startsWith("https://") || s.url.startsWith("http://")))
      .map(({ title, publisher, url }) => ({ title, publisher, url }));

  return {
    headline: d.headline,
    backdrop: d.marketBackdrop,
    backdropSources: sources(d.backdropSourceIds),
    drivers: d.returnDrivers.map((r) => ({
      heading: `${r.symbol} · ${r.name}`,
      meta: `${usd(r.contributionUsd)} (${pct(r.dayChangePct)})`,
      tone: tone(r.contributionUsd),
      text: r.why,
      sources: sources(r.sourceIds),
    })),
    movers: d.topMovers.map((m) => ({
      heading: `${m.symbol} · ${m.name}`,
      meta: pct(m.dayChangePct),
      tone: tone(m.dayChangePct),
      text: m.why,
      sources: sources(m.sourceIds),
    })),
    holdings: d.holdingInsights.map((h) => ({
      heading: `${h.symbol} · ${h.name}`,
      text: h.summary,
      sources: sources(h.sourceIds),
    })),
    events: d.upcomingEvents.map((e) => ({
      heading: `${day(e.date)} · ${e.title}`,
      meta: e.affects.join(", "),
      text: e.whyItMatters,
      sources: sources(e.sourceIds),
    })),
    risks: [] as Insight[],
    note: [`As of ${d.session}.`, ...d.caveats, d.disclaimer].join(" "),
  };
}

type Insight = { heading: string; meta?: string; tone?: string; text: string; sources: { title: string; publisher: string; url: string }[] };
export type Insights = ReturnType<typeof toInsights>;

// The panels under the headline: only those with something in them are shown.
const PANELS = { drivers: "driversCard", movers: "moversCard", holdings: "holdingsCard", events: "eventsCard", risks: "riskCard" } as const;
export function panelsMessage(insights: Insights) {
  const children = Object.entries(PANELS).flatMap(([key, id]) => (insights[key as keyof typeof PANELS].length ? [id] : []));
  return {
    version: "1.0",
    updateComponents: { surfaceId: "dashboard", components: [{ id: "insightsGrid", component: "Row", cell: "lg", children }] },
  };
}
