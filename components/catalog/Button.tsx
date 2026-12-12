import { createComponentImplementation } from "@a2ui/react";
import { ButtonApi } from "@/lib/catalog";
import css from "./catalog.module.css";

export const Button = createComponentImplementation(ButtonApi, ({ props }) => (
  <button
    className={`${css.button} ${props.variant === "primary" ? css.primary : ""}`}
    disabled={props.disabled}
    onClick={() => props.action()}
  >
    {props.label}
  </button>
));
