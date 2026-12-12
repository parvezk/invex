import { createComponentImplementation } from "@a2ui/react";
import { ButtonApi } from "@/lib/catalog";
import css from "./catalog.module.css";

const variants = { default: "", primary: css.primary, chip: css.chip };

export const Button = createComponentImplementation(ButtonApi, ({ props }) => (
  <button
    className={`${css.button} ${variants[props.variant ?? "default"]}`}
    disabled={props.disabled}
    onClick={() => props.action()}
  >
    {props.label}
  </button>
));
