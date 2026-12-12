import { createComponentImplementation } from "@a2ui/react";
import { TextFieldApi } from "@/lib/catalog";
import css from "./catalog.module.css";

export const TextField = createComponentImplementation(TextFieldApi, ({ props }) => (
  <input
    className={`${css.input} ${props.mono ? css.mono : ""}`}
    aria-label={props.label}
    placeholder={props.label}
    value={props.value ?? ""}
    disabled={props.disabled}
    onChange={(e) => props.setValue(e.target.value)}
    onKeyDown={(e) => {
      if (e.key === "Enter") props.submit?.();
    }}
  />
));
