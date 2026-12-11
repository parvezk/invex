import { createComponentImplementation } from "@a2ui/react";
import { Bar, BarChart, Cell, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { ChartApi } from "@/lib/catalog";
import { rowsOf, seriesColor, tone } from "./format";

const tick = { fill: "var(--color-muted)", fontSize: 10, fontFamily: "var(--font-mono)" };
const axis = { tick, tickLine: false, axisLine: { stroke: "var(--color-border)" } };

export const Chart = createComponentImplementation(ChartApi, ({ props }) => {
  const { type, x, y, series } = props;
  const rows = rowsOf(props.data).filter((r) => typeof r[y] === "number");

  if (type === "donut") {
    return (
      <ResponsiveContainer width="100%" height={170}>
        <PieChart>
          <Pie data={rows} nameKey={x} dataKey={y} innerRadius={48} outerRadius={78} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
            {rows.map((_, i) => (
              <Cell key={i} fill={seriesColor(i)} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    );
  }

  // One chart row per x value; with `series`, one numeric field per series name.
  const names = series ? [...new Set(rows.map((r) => String(r[series])))] : [y];
  const byX: Record<string, Record<string, unknown>> = {};
  for (const r of rows) (byX[String(r[x])] ??= { [x]: r[x] })[series ? String(r[series]) : y] = r[y];
  const data = Object.values(byX);
  const margin = { top: 8, right: 8, bottom: 0, left: -16 };

  if (type === "line") {
    return (
      <ResponsiveContainer width="100%" height={190}>
        <LineChart data={data} margin={margin}>
          <XAxis dataKey={x} {...axis} />
          <YAxis domain={["auto", "auto"]} {...axis} />
          {names.map((n, i) => (
            <Line key={n} dataKey={n} stroke={seriesColor(i)} strokeWidth={1.5} dot={false} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={190}>
      <BarChart data={data} margin={margin}>
        <XAxis dataKey={x} {...axis} />
        <YAxis {...axis} />
        <ReferenceLine y={0} stroke="var(--color-border)" />
        {names.map((n, i) => (
          <Bar key={n} dataKey={n} fill={seriesColor(i)} radius={2} isAnimationActive={false}>
            {props.color === "sign" && data.map((d, j) => <Cell key={j} fill={tone(d[n])} />)}
          </Bar>
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
});
