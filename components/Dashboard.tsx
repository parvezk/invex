"use client";

import { useState } from "react";
import { A2uiSurface, type ReactComponentImplementation } from "@a2ui/react";
import { MessageProcessor, type ActionPayload, type ProcessableMessagePayload } from "@a2ui/web_core";
import { invexCatalog } from "./catalog";

const SURFACE_ID = "dashboard";

type WatchItem = { ticker: string };

function createProcessor(messages: unknown[]) {
  const processor = new MessageProcessor<ReactComponentImplementation>([invexCatalog], onAction);

  // The same message an agent would send to change the data model.
  const updateDataModel = (path: string, value: unknown) =>
    processor.processMessages({ version: "1.0", updateDataModel: { surfaceId: SURFACE_ID, path, value } });

  // Actions arrive here. The watchlist ones are applied locally; adding a ticker fetches its quote first.
  async function onAction(action: ActionPayload) {
    const data = processor.getSurface(SURFACE_ID)!.dataModel;
    const watchlist = data.get<WatchItem[]>("/watchlist");
    const ticker = String(action.context.ticker ?? "").trim().toUpperCase();
    if (action.name === "watchlist.remove") {
      updateDataModel("/watchlist", watchlist.filter((w) => w.ticker !== ticker));
    } else if (action.name === "watchlist.add" && ticker && !watchlist.some((w) => w.ticker === ticker)) {
      const res = await fetch(`/api/quote?symbol=${encodeURIComponent(ticker)}`);
      if (res.ok) updateDataModel("/watchlist", [...watchlist, await res.json()]);
      updateDataModel("/newTicker", "");
    } else {
      console.log("A2UI action", action.name, action.context);
    }
  }

  processor.processMessages(messages as ProcessableMessagePayload);
  return processor;
}

export default function Dashboard({ messages }: { messages: unknown[] }) {
  const [processor] = useState(() => createProcessor(messages));
  const surface = processor.getSurface(SURFACE_ID);
  return surface ? <A2uiSurface surface={surface} /> : null;
}
