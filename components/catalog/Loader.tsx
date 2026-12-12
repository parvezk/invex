import { createComponentImplementation } from "@a2ui/react";
import { LoaderApi } from "@/lib/catalog";
import css from "./catalog.module.css";

// The status element is always in the page, empty while idle: screen readers
// announce text that appears inside an existing role="status" element.
export const Loader = createComponentImplementation(LoaderApi, ({ props }) => (
  <div role="status" className={css.loader}>
    {props.active && (
      <>
        <span className={css.spinner} />
        {props.text}
      </>
    )}
  </div>
));
