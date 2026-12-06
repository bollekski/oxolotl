import type { Texts } from "./texts/index.ts";

// Output of `evolve`. The JSON is the versioned contract of docs/cli-json.md (ADR-0009).

const evolveSchemaVersion = 1;

export function renderEvolveJson(started: { terminal: string }): string {
  return `${JSON.stringify({ schemaVersion: evolveSchemaVersion, ...started }, null, 2)}\n`;
}

export function renderEvolveLine(
  started: { terminal: string },
  texts: Texts,
): string {
  return `${texts.coachStarted(started.terminal)}\n`;
}
