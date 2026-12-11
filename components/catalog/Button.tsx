import { createComponentImplementation } from "@a2ui/react";
import { ButtonApi } from "@/lib/catalog";
import css from "./catalog.module.css";

export const Button = createComponentImplementation(ButtonApi, ({ props }) => (
  <button
    className={`${css.button} ${props.variant === "primary" ? css.primary : ""}`}
    onClick={() => props.action()}
  >
    {props.label}
  </button>
));
