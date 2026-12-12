// Server-only. LangSmith tracing for every Claude call the app makes. It is off until the
// Vercel project has LANGSMITH_API_KEY (and, optionally, LANGSMITH_PROJECT; the default is "invex").
import Anthropic from "@anthropic-ai/sdk";
import { Client } from "langsmith";
import { LangSmithTelemetry } from "langsmith/experimental/vercel";
import { wrapAnthropic } from "langsmith/wrappers/anthropic";
import { after } from "next/server";

const enabled = Boolean(process.env.LANGSMITH_API_KEY);
const client = enabled ? new Client() : undefined;
const projectName = process.env.LANGSMITH_PROJECT ?? "invex";

// A function's traces are sent in the background; send what is left once the response has finished.
function flushAfterResponse() {
  if (client) after(() => client.awaitPendingTraceBatches());
}

// An Anthropic client whose messages and Managed Agents sessions are traced.
export function anthropicClient(name: string) {
  flushAfterResponse();
  const anthropic = new Anthropic();
  return client ? wrapAnthropic(anthropic, { client, project_name: projectName, name }) : anthropic;
}

// AI SDK telemetry for streamText, or nothing when tracing is off.
export function aiTelemetry(name: string) {
  flushAfterResponse();
  return client ? { integrations: LangSmithTelemetry({ client, projectName, name }) } : undefined;
}
