import { createComponentImplementation } from "@a2ui/react";
import { ShowApi } from "@/lib/catalog";

export const Show = createComponentImplementation(ShowApi, ({ props, buildChild }) =>
  props.value === props.equals ? <>{buildChild(props.child)}</> : null,
);
