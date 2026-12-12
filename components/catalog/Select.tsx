import { createComponentImplementation } from "@a2ui/react";
import { SelectApi } from "@/lib/catalog";
import css from "./catalog.module.css";

export const Select = createComponentImplementation(SelectApi, ({ props }) => (
  <select
    className={`${css.input} ${css.select}`}
    aria-label={props.label}
    value={props.value ?? ""}
    disabled={props.disabled}
    onChange={(e) => props.setValue(e.target.value)}
  >
    {props.options.map((o) => (
      <option key={o.value} value={o.value}>
        {o.label}
      </option>
    ))}
  </select>
));
