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

/** Cumulative snapshots bracket the task, even when the session had an earlier turn. */
export function codexUsage(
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
  const before = entries.slice(0, start).findLast(hasSnapshot);
  const after = turns.findLast(hasSnapshot);
  const input = delta(before, after, "input_tokens");
  const cached = delta(before, after, "cached_input_tokens");
  const writes = delta(before, after, "cache_write_input_tokens");
  const context = record(
    turns.findLast(({ type }) => type === "turn_context")?.payload,
  );
  return {
    model: text(context?.model),
    effort: text(context?.effort),
    inputTokens: uncachedInput(input, cached, writes),
    outputTokens: measure(
      delta(before, after, "output_tokens"),
      "output tokens",
    ),
    cacheReadTokens: measure(cached, "cache read tokens"),
    cacheWriteTokens: measure(writes, "cache write tokens"),
    cost: unavailable("agent did not report costs"),
  };
}

function turnSpans(entry: Entry, end: number): boolean {
  if (entry.type !== "event_msg") return false;
  const payload = record(entry.payload);
  const started = number(payload?.started_at);
  const completed = timestamp(entry.timestamp);
  return (
    payload?.type === "task_complete" &&
    started !== undefined &&
    started * 1000 <= end &&
    completed !== undefined &&
    completed >= end
  );
}

// Only zero writes were observed. See Task usage in docs/orca-facts.md.
function uncachedInput(
  input: number | undefined,
  reads: number | undefined,
  writes: number | undefined,
): TokenUsage["inputTokens"] {
  if (input === undefined)
    return unavailable("agent did not report input tokens");
  if (reads === undefined)
    return unavailable("agent did not report cache read tokens");
  if (writes === undefined)
    return unavailable("agent did not report cache write tokens");
  if (writes > 0)
    return unavailable("unknown whether input includes cache writes");
  if (reads > input)
    return unavailable("cache reads exceed reported input tokens");
  return input - reads;
}

function snapshot(entry: Entry | undefined): Entry | undefined {
  if (entry?.type !== "event_msg") return undefined;
  const payload = record(entry.payload);
  return payload?.type === "token_count"
    ? record(record(payload.info)?.total_token_usage)
    : undefined;
}

function hasSnapshot(entry: Entry): boolean {
  return snapshot(entry) !== undefined;
}

function delta(
  before: Entry | undefined,
  after: Entry | undefined,
  field: string,
): number | undefined {
  const initial = before === undefined ? 0 : number(snapshot(before)?.[field]);
  const final = number(snapshot(after)?.[field]);
  return initial === undefined || final === undefined || final < initial
    ? undefined
    : final - initial;
}
