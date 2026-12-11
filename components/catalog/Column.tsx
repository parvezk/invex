import { createComponentImplementation } from "@a2ui/react";
import { ColumnApi } from "@/lib/catalog";
import { renderChildren } from "./children";
import css from "./catalog.module.css";

export const Column = createComponentImplementation(ColumnApi, ({ props, buildChild }) => (
  <div className={`${css.column} ${props.size ? css[props.size] : ""}`}>
    {renderChildren(props.children, buildChild)}
  </div>
));
