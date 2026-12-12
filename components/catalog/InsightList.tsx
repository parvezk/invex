import { createComponentImplementation } from "@a2ui/react";
import { InsightListApi } from "@/lib/catalog";
import { rowsOf } from "./format";
import { Sources } from "./SourceLinks";
import css from "./catalog.module.css";

const toneColor = (tone: unknown) =>
  tone === "up" ? "var(--color-up)" : tone === "down" ? "var(--color-down)" : "var(--color-muted)";

export const InsightList = createComponentImplementation(InsightListApi, ({ props }) => {
  const items = rowsOf(props.items);
  if (items.length === 0) return null;
  return (
    <div>
      {items.map((item, i) => (
        <div key={i} className={css.insight}>
          <div className={css.insightHead}>
            <span className={css.strong}>{String(item.heading)}</span>
            {item.meta !== undefined && (
              <span className={`${css.num} ${css.small}`} style={{ color: toneColor(item.tone) }}>
                {String(item.meta)}
              </span>
            )}
          </div>
          <p>{String(item.text)}</p>
          <Sources sources={item.sources} />
        </div>
      ))}
    </div>
  );
});
