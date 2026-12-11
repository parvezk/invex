import { createComponentImplementation } from "@a2ui/react";
import { WatchCardApi } from "@/lib/catalog";
import { SparklineView } from "./Sparkline";
import { num, pct, signed, tone } from "./format";
import css from "./catalog.module.css";

export const WatchCard = createComponentImplementation(WatchCardApi, ({ props }) => (
  <div className={`${css.card} ${css.watch}`}>
    <div className={css.watchName}>
      <div className={`${css.num} ${css.strong}`}>{props.ticker}</div>
      <div className={css.muted}>{props.name}</div>
    </div>
    <div className={css.watchSpark}>
      <SparklineView values={props.day} height={28} />
    </div>
    <div className={css.watchPrice}>
      <div className={css.num}>{num(props.price)}</div>
      <div className={`${css.num} ${css.tiny}`} style={{ color: tone(props.change) }}>
        {signed(props.change)} ({pct(props.changePct)})
      </div>
    </div>
    <button className={css.icon} aria-label={`Remove ${props.ticker} from watchlist`} onClick={() => props.remove()}>
      <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
        <path d="M2 2 L10 10 M10 2 L2 10" stroke="currentColor" strokeWidth="1.5" fill="none" />
      </svg>
    </button>
  </div>
));
