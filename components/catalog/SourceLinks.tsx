import { createComponentImplementation } from "@a2ui/react";
import { SourceLinksApi } from "@/lib/catalog";
import { rowsOf } from "./format";
import css from "./catalog.module.css";

// The citation line: the publisher is the link, the article title its tooltip.
// InsightList uses it for each item. Nothing for an empty or missing list.
export function Sources({ sources }: { sources: unknown }) {
  const list = rowsOf(sources);
  if (list.length === 0) return null;
  return (
    <div className={css.sources}>
      {list.map((s, i) => (
        <a key={i} href={String(s.url)} title={String(s.title)} target="_blank" rel="noopener noreferrer">
          {String(s.publisher)}
        </a>
      ))}
    </div>
  );
}

export const SourceLinks = createComponentImplementation(SourceLinksApi, ({ props }) => (
  <Sources sources={props.sources} />
));
