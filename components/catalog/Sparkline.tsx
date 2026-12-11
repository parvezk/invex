import { createComponentImplementation } from "@a2ui/react";
import { Area, AreaChart, ResponsiveContainer, YAxis } from "recharts";
import { SparklineApi } from "@/lib/catalog";
import { tone } from "./format";

// Small area graph. Green when the series ends at or above its start, red below.
export function SparklineView({ values, height = 36 }: { values: unknown; height?: number }) {
  const data = (Array.isArray(values) ? values : []).map((v) => ({ v }));
  if (data.length < 2) return <div style={{ height }} />;
  const color = tone(data[data.length - 1].v - data[0].v || 1);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
        <YAxis hide domain={["dataMin", "dataMax"]} />
        <Area dataKey="v" stroke={color} strokeWidth={1.5} fill={color} fillOpacity={0.16} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export const Sparkline = createComponentImplementation(SparklineApi, ({ props }) => (
  <SparklineView values={props.values} />
));
