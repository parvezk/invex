import { Suspense } from "react";
import DashboardLoader from "@/components/DashboardLoader";
import { buildDataModel } from "@/lib/data/dashboard";
import layout from "@/lib/layout/dashboard.json";

// The layout file holds two A2UI messages: createSurface and updateComponents.
// The data model is always built from live Yahoo quotes.
async function LiveDashboard() {
  const [createSurface, updateComponents] = layout;
  const dataMessage = { version: "1.0", updateDataModel: { surfaceId: "dashboard", path: "/", value: await buildDataModel() } };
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
