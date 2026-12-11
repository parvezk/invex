import { createComponentImplementation } from "@a2ui/react";
import { HoldingsTableApi } from "@/lib/catalog";
import { num, pct, qty, rowsOf, signed, tone } from "./format";
import css from "./catalog.module.css";

const head = ["Symbol", "Price", "Qty", "P/E", "Day change", "Total gain/loss", "Market value", "% of portfolio"];

export const HoldingsTable = createComponentImplementation(HoldingsTableApi, ({ props }) => (
  <div className={css.scroll}>
    <table className={css.table}>
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h} scope="col">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rowsOf(props.rows).map((r) => (
          <tr key={String(r.symbol)}>
            <th scope="row">
              <span className={`${css.num} ${css.strong} ${css.symbol}`}>{String(r.symbol)}</span>
              <span className={css.muted}>{String(r.name)}</span>
            </th>
            <td className={css.num}>{num(r.price)}</td>
            <td className={css.num}>{qty(r.quantity)}</td>
            <td className={css.num}>{num(r.pe, 1)}</td>
            <td className={css.num} style={{ color: tone(r.dayChangePct) }}>{pct(r.dayChangePct)}</td>
            <td className={css.num} style={{ color: tone(r.gain) }}>{signed(r.gain)}</td>
            <td className={css.num}>{num(r.value)}</td>
            <td className={css.num}>{pct(r.weightPct, false)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
));
