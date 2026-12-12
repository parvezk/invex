import type { ReactNode } from "react";

type ChildRef = string | { id: string; basePath: string };

// Renders a resolved ChildList: a static id list, or one template instance per data row.
export const renderChildren = (
  children: ChildRef[],
  buildChild: (id: string, basePath?: string) => ReactNode,
) => children.map((c) => (typeof c === "string" ? buildChild(c) : buildChild(c.id, c.basePath)));
