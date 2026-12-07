import type { Measured, TaskExecution } from "../runner.contract/index.ts";

export type Usage = Omit<
  TaskExecution,
  "agent" | "model" | "effort" | "durationMs"
>;

export type SessionUsage = Usage & {
  model?: string | undefined;
  effort?: string | undefined;
};

/** What an agent's session records of tokens and cost; the user's messages are counted apart. */
export type TokenUsage = Omit<SessionUsage, "userMessages">;

export function unavailable(unavailable: string): { unavailable: string } {
  return { unavailable };
}

export function missingUsage(reason: string): SessionUsage {
  const missing = unavailable(reason);
  return {
    inputTokens: missing,
    outputTokens: missing,
    cacheTokens: missing,
    cost: missing,
    userMessages: missing,
  };
}

export function record(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

export function number(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : undefined;
}

export function text(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

export function measure(
  value: number | undefined,
  field: string,
): Measured<number> {
  return value ?? unavailable(`agent did not report ${field}`);
}

export function timestamp(value: unknown): number | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)
    ? `${value.replace(" ", "T")}Z`
    : value;
  const time = Date.parse(normalized);
  return Number.isFinite(time) ? time : undefined;
}

export function messageText(
  message: Record<string, unknown> | undefined,
): string[] {
  const content = message?.content;
  if (typeof content === "string") return [content];
  if (!Array.isArray(content)) return [];
  return content.flatMap((part) => {
    const text = record(part)?.text;
    return typeof text === "string" ? [text] : [];
  });
}
