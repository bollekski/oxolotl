import { readdir, readFile, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import type {
  AgentSession,
  AgentSessions,
  SessionPrompt,
  SessionSearch,
} from "../agent-catalog.contract/index.ts";
import { messageText, record, timestamp } from "./session-record.ts";
import { claudeUsage } from "./usage-claude.ts";
import { codexUsage } from "./usage-codex.ts";
import { typedMessages } from "./user-messages.ts";

/** The agents whose session files the catalog reads. */
export type SessionAgent = "claude" | "codex";

type SessionEntry = Record<string, unknown>;

export function agentSessions(agent: SessionAgent): AgentSessions {
  return {
    find: (search) => findSessions(agent, search),
    folders: (search) => sessionFolders(agent, search),
  };
}

async function* findSessions(
  agent: SessionAgent,
  search: SessionSearch,
): AsyncGenerator<AgentSession> {
  for (const folder of sessionFolders(agent, search)) {
    for (const name of await sessionNames(folder)) {
      const path = join(folder, name);
      if ((await stat(path)).mtimeMs < search.since) continue;
      const contents = await readFile(path, "utf8");
      if (!search.mentions.every((mention) => contents.includes(mention)))
        continue;
      const entries = sessionEntries(contents);
      if (agent === "codex" && !codexWorker(entries[0], search.checkout))
        continue;
      yield sessionOf(agent, entries, search.checkout);
    }
  }
}

function sessionOf(
  agent: SessionAgent,
  entries: SessionEntry[],
  checkout: string,
): AgentSession {
  return {
    prompts: entries.flatMap((entry, index) =>
      promptOf(agent, entry, index, checkout),
    ),
    lastAt: lastTimeOf(entries),
    usage: (start, end) =>
      agent === "claude"
        ? claudeUsage(entries, start, end)
        : codexUsage(entries, start, end),
    typedMessages: (from, to) => typedMessages(agent, entries.slice(from, to)),
  };
}

function lastTimeOf(entries: SessionEntry[]): number | undefined {
  for (let index = entries.length - 1; index >= 0; index--) {
    const time = timestamp(entries[index]?.timestamp);
    if (time !== undefined) return time;
  }
  return undefined;
}

function sessionFolders(agent: SessionAgent, search: SessionSearch): string[] {
  if (agent === "claude") {
    return [
      join(
        process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude"),
        "projects",
        search.checkout.replace(/[^a-zA-Z0-9]/g, "-"),
      ),
    ];
  }
  const base = join(
    process.env.CODEX_HOME ?? join(homedir(), ".codex"),
    "sessions",
  );
  // Session folder dates are local to the launching agent. Include both sides of UTC midnight.
  const day = 86_400_000;
  return [-day, 0, day].map((offset) =>
    join(
      base,
      ...new Date(search.since + offset).toISOString().slice(0, 10).split("-"),
    ),
  );
}

async function sessionNames(folder: string): Promise<string[]> {
  try {
    return (await readdir(folder, { withFileTypes: true }))
      .filter((entry) => entry.isFile() && entry.name.endsWith(".jsonl"))
      .map(({ name }) => name);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT")
      return [];
    throw error;
  }
}

function sessionEntries(contents: string): SessionEntry[] {
  // The writer can be in the middle of appending the last JSONL record.
  const entries = [];
  const lines = contents.split("\n");
  for (const line of lines.slice(0, -1)) {
    if (line.trim() === "") continue;
    try {
      const entry = record(JSON.parse(line));
      if (entry !== undefined) entries.push(entry);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      throw Object.assign(
        new Error("Cannot parse a complete session record."),
        { code: "invalid_session_json" },
      );
    }
  }
  return entries;
}

/**
 * Whether `recorded` names the folder `checkout`. On Windows git writes `/` in a path where the
 * agents write a backslash.
 */
function isFolder(recorded: unknown, checkout: string): boolean {
  return (
    typeof recorded === "string" && resolve(recorded) === resolve(checkout)
  );
}

/** Whether codex wrote the session for the checkout's own conversation, not for a subagent. */
function codexWorker(
  first: SessionEntry | undefined,
  checkout: string,
): boolean {
  const meta = record(first?.payload);
  return (
    first?.type === "session_meta" &&
    isFolder(meta?.cwd, checkout) &&
    record(meta?.source)?.subagent === undefined
  );
}

function promptOf(
  agent: SessionAgent,
  entry: SessionEntry,
  index: number,
  checkout: string,
): SessionPrompt[] {
  const message = userMessage(agent, entry, checkout);
  if (message?.role !== "user") return [];
  return [
    {
      record: index,
      at: timestamp(entry.timestamp),
      texts: messageText(message),
    },
  ];
}

function userMessage(
  agent: SessionAgent,
  entry: SessionEntry,
  checkout: string,
): SessionEntry | undefined {
  if (agent === "codex")
    return entry.type === "response_item" ? record(entry.payload) : undefined;
  if (
    entry.type !== "user" ||
    !isFolder(entry.cwd, checkout) ||
    entry.isSidechain === true
  )
    return undefined;
  return record(entry.message);
}
