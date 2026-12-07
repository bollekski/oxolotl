import type { UserMessage } from "../agent-catalog.contract/index.ts";
import { messageText, record, timestamp } from "./session-record.ts";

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

/** The messages the user typed in the entries, without Orca's notices, oldest first. */
export function typedMessages(
  agent: "claude" | "codex",
  entries: Entry[],
): UserMessage[] {
  const typedText = agent === "claude" ? claudeTypedText : codexTypedText;
  return entries.flatMap((entry) => {
    const time = timestamp(entry.timestamp);
    const texts = typedText(entry);
    if (
      time === undefined ||
      texts === undefined ||
      texts.length === 0 ||
      texts.some((text) => orcaNotice.test(text))
    )
      return [];
    return [{ at: new Date(time).toISOString(), text: texts.join("\n") }];
  });
}

function claudeTypedText(entry: Entry): string[] | undefined {
  if (
    entry.type !== "user" ||
    entry.isSidechain === true ||
    entry.isMeta === true ||
    record(entry.origin)?.kind !== "human"
  )
    return undefined;
  const message = record(entry.message);
  return message?.role === "user" ? messageText(message) : undefined;
}

function codexTypedText(entry: Entry): string[] | undefined {
  const payload = record(entry.payload);
  if (
    entry.type !== "response_item" ||
    payload?.type !== "message" ||
    payload.role !== "user"
  )
    return undefined;
  const texts = messageText(payload);
  return texts.some((text) => codexContext.test(text)) ? undefined : texts;
}
