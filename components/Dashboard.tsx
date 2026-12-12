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
    } else if (action.name === "prompt.fill") {
      // A sample prompt was clicked: put its text in the prompt box. The user still presses Generate.
      updateDataModel("/prompt", action.context.prompt);
    } else if (action.name === "portfolio.reset") {
      updateDataModel("/prompt", "");
      resetView();
    } else if (action.name === "portfolio.prompt") {
      const prompt = String(action.context.prompt ?? "").trim();
      // An empty prompt puts the default view back.
      if (!prompt) {
        resetView();
        return;
      }
      // Lock the prompt box and show the loader until the reply has finished.
      updateDataModel("/busy", true);
      let rendered = false;
      try {
        const res = await fetch("/api/view", {
          method: "POST",
          body: JSON.stringify({
            prompt,
            holdings: data.get("/portfolio/holdings"),
            model: data.get("/model"),
            effort: data.get("/effort"),
          }),
        });
        await applyLines(res, (message) => {
          if (message.updateComponents) rendered = true;
        });
      } catch (error) {
        console.error(error);
      } finally {
        // No new view arrived: say so in the view instead of leaving the old one with no feedback.
        if (!rendered) showMessage("Couldn't generate that view. Try again or rephrase.");
        updateDataModel("/busy", false);
      }
    } else if (action.name === "insights.run") {
      // "risk" asks a Claude model about the numbers on screen (seconds). The others run Spine, a managed
      // agent that searches the web (a minute or more) and sends status lines meanwhile.
      const request = String(action.context.request);
      const risk = request === "risk";
      updateDataModel("/spine", {
        ...data.get<object>("/spine"),
        busy: true,
        state: "loading",
        status: risk ? "Claude is reading your numbers…" : "Starting Spine…",
      });
      try {
        const res = await fetch(risk ? "/api/risk" : "/api/spine", {
          method: "POST",
          body: JSON.stringify({
            request,
            symbol: data.get("/spine/symbol"),
            holdings: data.get("/portfolio/holdings"),
            model: data.get("/model"),
            effort: data.get("/effort"),
          }),
        });
        await applyLines(res, () => {});
      } catch (error) {
        console.error(error);
      } finally {
        if (data.get("/spine/state") !== "ready") updateDataModel("/spine/state", "error");
        updateDataModel("/spine/busy", false);
      }
    }
  }

  // Puts the default portfolio view back by replaying the layout, except the insights panel row:
  // the last insights result chose which panels it shows.
  function resetView() {
    const layout = messages[1] as { updateComponents: { components: { id: string }[] } };
    const components = layout.updateComponents.components.filter((c) => c.id !== "insightsGrid");
    processor.processMessages({ ...layout, updateComponents: { ...layout.updateComponents, components } } as ProcessableMessagePayload);
  }

  // A reply is JSON Lines: apply each A2UI message as soon as its line is complete.
  async function applyLines(res: Response, each: (message: Record<string, unknown>) => void) {
    if (!res.ok) throw new Error(await res.text());
    const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      const lines = (buffer + value).split("\n");
      buffer = lines.pop()!;
      for (const line of lines) {
        const message = JSON.parse(line);
        processor.processMessages(message);
        each(message);
      }
    }
  }

  // Replaces the portfolio view with one line of text.
  function showMessage(text: string) {
    processor.processMessages({
      version: "1.0",
      updateComponents: {
        surfaceId: SURFACE_ID,
        components: [
          { id: "portfolioView", component: "Column", children: ["genMessage"] },
          { id: "genMessage", component: "Text", text },
        ],
      },
    } as ProcessableMessagePayload);
  }

  processor.processMessages(messages as ProcessableMessagePayload);
  return processor;
}

export default function Dashboard({ messages }: { messages: unknown[] }) {
  const [processor] = useState(() => createProcessor(messages));
  const surface = processor.getSurface(SURFACE_ID);
  return surface ? <A2uiSurface surface={surface} /> : null;
}
