import { createComponentImplementation } from "@a2ui/react";
import { LegendApi } from "@/lib/catalog";
import { pct, rowsOf, seriesColor } from "./format";
import css from "./catalog.module.css";

export const Legend = createComponentImplementation(LegendApi, ({ props }) => (
  <div className={css.legend}>
    {rowsOf(props.data).map((row, i) => (
      <span key={i}>
        <i style={{ background: seriesColor(i) }} />
        {String(row[props.label])}
        {props.value && <span className={`${css.num} ${css.muted}`}>{pct(row[props.value], false)}</span>}
      </span>
    ))}
  </div>
));
