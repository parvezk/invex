import { createComponentImplementation } from "@a2ui/react";
import { TextApi } from "@/lib/catalog";
import css from "./catalog.module.css";

export const Text = createComponentImplementation(TextApi, ({ props }) => {
  if (props.variant === "heading") return <h1 className={css.heading}>{props.text}</h1>;
  if (props.variant === "title") return <h2 className={css.title}>{props.text}</h2>;
  return <p>{props.text}</p>;
});
