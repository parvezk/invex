import { createComponentImplementation } from "@a2ui/react";
import { RowApi } from "@/lib/catalog";
import { renderChildren } from "./children";
import css from "./catalog.module.css";

export const Row = createComponentImplementation(RowApi, ({ props, buildChild }) => (
  <div className={`${css.row} ${props.cell ? css[props.cell] : ""}`}>
    {renderChildren(props.children, buildChild)}
  </div>
));
