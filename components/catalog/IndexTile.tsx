import { createComponentImplementation } from "@a2ui/react";
import { IndexTileApi } from "@/lib/catalog";
import { SparklineView } from "./Sparkline";
import { num, pct, signed, tone } from "./format";
import css from "./catalog.module.css";

export const IndexTile = createComponentImplementation(IndexTileApi, ({ props }) => (
  <div className={`${css.card} ${css.tile}`}>
    <div className={css.label}>{props.name}</div>
    <div className={`${css.num} ${css.big}`}>{num(props.points)}</div>
    <div className={`${css.num} ${css.small}`} style={{ color: tone(props.change) }}>
      {(props.change ?? 0) < 0 ? "▼" : "▲"} {signed(props.change)} ({pct(props.changePct)})
    </div>
    <SparklineView values={props.day} />
  </div>
));
