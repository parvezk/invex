import { Suspense } from "react";
import DashboardLoader from "@/components/DashboardLoader";
import { buildDataModel } from "@/lib/data/dashboard";
import sample from "@/lib/sample/dashboard.json";

// The sample file holds three A2UI messages: createSurface, updateComponents (the layout)
// and updateDataModel (made-up numbers). Live mode keeps the layout and swaps in real data.
// INVEX_SAMPLE=1 renders the sample as is, for working offline.
async function LiveDashboard() {
  const [createSurface, updateComponents, sampleData] = sample;
  const dataMessage =
    process.env.INVEX_SAMPLE === "1"
      ? sampleData
      : { version: "1.0", updateDataModel: { surfaceId: "dashboard", path: "/", value: await buildDataModel() } };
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
