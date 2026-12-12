import { createComponentImplementation } from "@a2ui/react";
import { ViewSwitchApi } from "@/lib/catalog";
import css from "./catalog.module.css";

const views = [
  ["charts", "Charts"],
  ["table", "Table"],
];

export const ViewSwitch = createComponentImplementation(ViewSwitchApi, ({ props }) => (
  <div className={css.switch} role="group" aria-label="View">
    {views.map(([value, label]) => (
      <button key={value} aria-pressed={props.value === value} onClick={() => props.setValue(value)}>
        {label}
      </button>
    ))}
  </div>
));
