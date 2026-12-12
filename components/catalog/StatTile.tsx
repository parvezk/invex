import { createComponentImplementation } from "@a2ui/react";
import { StatTileApi } from "@/lib/catalog";
import { pct, tone, usd } from "./format";
import css from "./catalog.module.css";

export const StatTile = createComponentImplementation(StatTileApi, ({ props }) => (
  <div className={`${css.card} ${css.stat}`}>
    <div className={css.label}>{props.label}</div>
    <div className={`${css.num} ${css.big}`}>{usd(props.value, props.format === "signedCurrency")}</div>
    {props.deltaPct !== undefined && (
      <div className={`${css.num} ${css.tiny}`} style={{ color: tone(props.deltaPct) }}>
        {pct(props.deltaPct)}
      </div>
    )}
  </div>
));
