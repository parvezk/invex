"use client";

import dynamic from "next/dynamic";

// The A2UI renderer and the charts need the DOM, so the surface renders in the browser only.
export default dynamic(() => import("./Dashboard"), { ssr: false });
