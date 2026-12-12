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

  // Actions arrive here. Watchlist actions change the data model directly; a prompt asks Claude for a new view.
  async function onAction(action: ActionPayload): Promise<void> {
    const data = processor.getSurface(SURFACE_ID)!.dataModel;
    const watchlist = data.get<WatchItem[]>("/watchlist");
    const ticker = String(action.context.ticker ?? "").trim().toUpperCase();
    if (action.name === "watchlist.remove") {
      updateDataModel("/watchlist", watchlist.filter((w) => w.ticker !== ticker));
    } else if (action.name === "watchlist.add" && ticker && !watchlist.some((w) => w.ticker === ticker)) {
      const res = await fetch(`/api/quote?symbol=${encodeURIComponent(ticker)}`);
      if (res.ok) {
        const item: WatchItem = await res.json();
        // Read the list again: it may have changed while the quote was loading.
        const current = data.get<WatchItem[]>("/watchlist").filter((w) => w.ticker !== item.ticker);
        updateDataModel("/watchlist", [...current, item]);
      }
      updateDataModel("/newTicker", "");
    } else if (action.name === "portfolio.prompt") {
      const prompt = String(action.context.prompt ?? "").trim();
      // An empty prompt puts the default view back.
      if (!prompt) {
        processor.processMessages(messages[1] as ProcessableMessagePayload);
        return;
      }
      // Lock the prompt box and show the loader until the reply has finished.
      updateDataModel("/busy", true);
      try {
        const res = await fetch("/api/view", {
          method: "POST",
          body: JSON.stringify({ prompt, holdings: data.get("/portfolio/holdings") }),
        });
        // The reply is JSON Lines: apply each A2UI message as soon as its line is complete.
        const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          const lines = (buffer + value).split("\n");
          buffer = lines.pop()!;
          for (const line of lines) processor.processMessages(JSON.parse(line));
        }
      } finally {
        updateDataModel("/busy", false);
      }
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
