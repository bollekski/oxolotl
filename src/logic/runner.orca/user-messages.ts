import { messageText, record, timestamp } from "./usage-record.ts";

type Entry = Record<string, unknown>;

/**
 * Orca writes this notice into a worker's terminal when mail arrives; the agent records it like a
 * message the user typed (docs/orca-facts.md, "Text in a worker's terminal").
 */
const orcaNotice =
  /^\s*You have \d+ orchestration messages?\. Run `orca orchestration check\b/;

/** codex records the context it injects (skills, AGENTS.md, environment) as user messages too. */
const codexContext =
  /^\s*(?:<([a-z_]+)>[\s\S]*<\/\1>\s*$|# AGENTS\.md instructions for )/;

/** Counts the user's messages after the dispatch prompt at `start` up to the end of the task. */
export function claudeUserMessages(
  entries: Entry[],
  start: number,
  end: number | undefined,
): number {
  return countTyped(entries, start, end, (entry) => {
    if (
      entry.type !== "user" ||
      entry.isSidechain === true ||
      entry.isMeta === true ||
      record(entry.origin)?.kind !== "human"
    )
      return undefined;
    const message = record(entry.message);
    return message?.role === "user" ? messageText(message) : undefined;
  });
}

export function codexUserMessages(
  entries: Entry[],
  start: number,
  end: number | undefined,
): number {
  return countTyped(entries, start, end, (entry) => {
    const payload = record(entry.payload);
    if (
      entry.type !== "response_item" ||
      payload?.type !== "message" ||
      payload.role !== "user"
    )
      return undefined;
    const texts = messageText(payload);
    return texts.some((text) => codexContext.test(text)) ? undefined : texts;
  });
}

function countTyped(
  entries: Entry[],
  start: number,
  end: number | undefined,
  typedText: (entry: Entry) => string[] | undefined,
): number {
  return entries.slice(start + 1).filter((entry) => {
    const time = timestamp(entry.timestamp);
    if (time === undefined || (end !== undefined && time > end)) return false;
    const texts = typedText(entry);
    return (
      texts !== undefined &&
      texts.length > 0 &&
      !texts.some((text) => orcaNotice.test(text))
    );
  }).length;
}
