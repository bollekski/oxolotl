import type { TokenUsage } from "../agent-catalog.contract/index.ts";
import {
  measure,
  number,
  record,
  text,
  timestamp,
  unavailable,
} from "./session-record.ts";

type Entry = Record<string, unknown>;

/** Counts one usage entry per assistant message. A streamed message may produce several rows. */
export function claudeUsage(
  entries: Entry[],
  start: number,
  end: number | undefined,
): TokenUsage {
  const task = entries.slice(start);
  const boundary =
    end === undefined ? -1 : task.findIndex((entry) => turnSpans(entry, end));
  const turns =
    boundary === -1
      ? task.filter(
          (entry) =>
            end === undefined || (timestamp(entry.timestamp) ?? end) <= end,
        )
      : task.slice(0, boundary + 1);
  const messages = new Map<string, Entry>();
  const models = new Set<string>();
  for (const entry of turns) {
    if (entry.type !== "assistant" || entry.isSidechain === true) continue;
    const message = record(entry.message);
    const usage = record(message?.usage);
    if (
      message?.model === "<synthetic>" ||
      typeof message?.id !== "string" ||
      usage === undefined
    )
      continue;
    messages.set(message.id, usage);
    const model = text(message.model);
    if (model !== undefined) models.add(model);
  }
  const usages = [...messages.values()];
  return {
    model: models.size > 0 ? [...models].join(", ") : undefined,
    inputTokens: measure(sum(usages, "input_tokens"), "input tokens"),
    outputTokens: measure(sum(usages, "output_tokens"), "output tokens"),
    cacheTokens: measure(cacheTokens(usages), "cache tokens"),
    cost: claudeCost(entries, start, task, boundary),
  };
}

function turnSpans(entry: Entry, end: number): boolean {
  if (entry.type !== "system" || entry.subtype !== "turn_duration")
    return false;
  const completed = timestamp(entry.timestamp);
  const elapsed = number(entry.durationMs);
  return (
    completed !== undefined &&
    elapsed !== undefined &&
    completed >= end &&
    completed - elapsed <= end
  );
}

function sum(usages: Entry[], key: string): number | undefined {
  if (usages.length === 0) return undefined;
  let total = 0;
  for (const usage of usages) {
    const count = number(usage[key]);
    if (count === undefined) return undefined;
    total += count;
  }
  return total;
}

function cacheTokens(usages: Entry[]): number | undefined {
  const reads = sum(usages, "cache_read_input_tokens");
  const writes = sum(usages, "cache_creation_input_tokens");
  return reads === undefined || writes === undefined
    ? undefined
    : reads + writes;
}

function claudeCost(
  entries: Entry[],
  start: number,
  task: Entry[],
  boundary: number,
): TokenUsage["cost"] {
  const previous = entries.slice(0, start);
  const earlierCost = previous.findLast(isCost);
  const before =
    earlierCost === undefined &&
    !previous.some(({ type }) => type === "assistant")
      ? 0
      : knownCost(earlierCost);
  // The cost snapshot may be flushed on process exit, after the last turn's duration event.
  const followingTurn =
    boundary === -1
      ? -1
      : task.findIndex(
          ({ type, timestamp }, index) =>
            index > boundary &&
            type === "user" &&
            typeof timestamp === "string",
        );
  const snapshot = (
    followingTurn === -1 ? task : task.slice(0, followingTurn)
  ).findLast(isCost);
  const after = knownCost(snapshot);
  if (before === undefined || after === undefined || after < before) {
    return unavailable("agent did not report a cost attributable to the task");
  }
  return { amount: Number((after - before).toFixed(8)), currency: "USD" };
}

function isCost(entry: Entry): boolean {
  return entry.type === "cost-state";
}

function knownCost(entry: Entry | undefined): number | undefined {
  return entry?.hasUnknownModelCost === false
    ? number(entry.totalCostUSD)
    : undefined;
}
