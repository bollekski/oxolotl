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
    inputTokens: measure(uncachedInput(input, cached), "input tokens"),
    outputTokens: measure(
      delta(before, after, "output_tokens"),
      "output tokens",
    ),
    cacheTokens: measure(
      cached === undefined || writes === undefined
        ? undefined
        : cached + writes,
      "cache tokens",
    ),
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

// codex counts cache reads in its input tokens; the report shows them as cache only, as for claude.
function uncachedInput(
  input: number | undefined,
  cached: number | undefined,
): number | undefined {
  return input === undefined || cached === undefined || cached > input
    ? undefined
    : input - cached;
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
