import { createComponentImplementation } from "@a2ui/react";
import { CardApi } from "@/lib/catalog";
import { renderChildren } from "./children";
import css from "./catalog.module.css";

export const Card = createComponentImplementation(CardApi, ({ props, buildChild }) => (
  <section className={css.card}>
    {props.title && <h3 className={css.cardTitle}>{props.title}</h3>}
    {renderChildren(props.children, buildChild)}
  </section>
));
