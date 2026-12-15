import type { TokenUsage } from "../agent-catalog.contract/index.ts";
import type { Measured } from "../runner.contract/index.ts";

/** What a dispatch's session recorded: tokens, cost, the model and effort it named, and the user's messages. */
export type SessionUsage = TokenUsage & { userMessages: Measured<number> };

export function unavailable(unavailable: string): { unavailable: string } {
  return { unavailable };
}

export function missingUsage(reason: string): SessionUsage {
  const missing = unavailable(reason);
  return {
    inputTokens: missing,
    outputTokens: missing,
    cacheReadTokens: missing,
    cacheWriteTokens: missing,
    cost: missing,
    userMessages: missing,
  };
}

export function record(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

export function text(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

/** Orca reports a time as ISO 8601 or as `YYYY-MM-DD HH:MM:SS` in UTC. */
export function timestamp(value: unknown): number | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)
    ? `${value.replace(" ", "T")}Z`
    : value;
  const time = Date.parse(normalized);
  return Number.isFinite(time) ? time : undefined;
}
