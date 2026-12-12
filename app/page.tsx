import { Suspense } from "react";
import DashboardLoader from "@/components/DashboardLoader";
import { buildDataModel } from "@/lib/data/dashboard";
import layout from "@/lib/layout/dashboard.json";

// The layout file holds two A2UI messages: createSurface and updateComponents.
// The data model is always built from live Yahoo quotes.
async function LiveDashboard() {
  const [createSurface, updateComponents] = layout;
  const data = await buildDataModel();
  // The holding picker next to "About this holding" lists the holdings that have news (not cash).
  const picker = updateComponents.updateComponents!.components.find((c) => c.id === "insightsSymbol")!;
  picker.options = data.portfolio.holdings.flatMap((h) => (h.type === "Cash" ? [] : [{ value: h.symbol, label: h.symbol }]));
  data.spine.symbol = picker.options[0]?.value ?? "";
  const dataMessage = { version: "1.0", updateDataModel: { surfaceId: "dashboard", path: "/", value: data } };
  return <DashboardLoader messages={[createSurface, updateComponents, dataMessage]} />;
}

export default function Home() {
  return (
    <main>
      {/* Quotes are fetched on every request, so this part streams in after the shell. */}
      <Suspense fallback={<p>Loading quotes…</p>}>
        <LiveDashboard />
      </Suspense>
    </main>
  );
}
