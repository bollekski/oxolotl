import { readdir, readFile, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { claudeUsage } from "./usage-claude.ts";
import { codexUsage } from "./usage-codex.ts";
import {
  messageText,
  missingUsage,
  record,
  type SessionUsage,
  timestamp,
} from "./usage-record.ts";
import { claudeUserMessages, codexUserMessages } from "./user-messages.ts";

export type DispatchSession = {
  taskId: string;
  dispatchId: string;
  checkout: string;
  start: number;
  end: number | undefined;
};

type SessionEntry = Record<string, unknown>;

/** Orca puts the task and dispatch identifiers in the user prompt of the actual worker. */
export async function sessionUsage(
  agent: "claude" | "codex",
  dispatch: DispatchSession,
): Promise<SessionUsage> {
  try {
    return await findUsage(agent, dispatch);
  } catch (error) {
    const code =
      error instanceof Error && "code" in error ? String(error.code) : null;
    if (code === null) throw error;
    return missingUsage(`could not read local session records (${code})`);
  }
}

async function findUsage(
  agent: "claude" | "codex",
  dispatch: DispatchSession,
): Promise<SessionUsage> {
  let found: SessionUsage | undefined;
  for (const folder of sessionFolders(agent, dispatch)) {
    for (const name of await sessionNames(folder)) {
      const path = join(folder, name);
      if ((await stat(path)).mtimeMs < dispatch.start) continue;
      const contents = await readFile(path, "utf8");
      if (
        !contents.includes(`Your task ID is: ${dispatch.taskId}`) ||
        !contents.includes(`--dispatch-id ${dispatch.dispatchId}`)
      )
        continue;
      const entries = sessionEntries(contents);
      if (agent === "codex" && !codexWorker(entries[0], dispatch.checkout))
        continue;
      const start = entries.findIndex((entry) =>
        matchesDispatch(agent, entry, dispatch),
      );
      if (start === -1) continue;
      if (found !== undefined)
        return missingUsage("more than one local session matches the dispatch");
      found =
        agent === "claude"
          ? {
              ...claudeUsage(entries, start, dispatch.end),
              userMessages: claudeUserMessages(entries, start, dispatch.end),
            }
          : {
              ...codexUsage(entries, start, dispatch.end),
              userMessages: codexUserMessages(entries, start, dispatch.end),
            };
    }
  }
  return (
    found ?? missingUsage("runner found no local session matching the dispatch")
  );
}

function sessionFolders(
  agent: "claude" | "codex",
  dispatch: DispatchSession,
): string[] {
  if (agent === "claude") {
    return [
      join(
        process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude"),
        "projects",
        dispatch.checkout.replace(/[^a-zA-Z0-9]/g, "-"),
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
      ...new Date(dispatch.start + offset)
        .toISOString()
        .slice(0, 10)
        .split("-"),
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

function codexWorker(
  first: SessionEntry | undefined,
  checkout: string,
): boolean {
  const meta = record(first?.payload);
  return (
    first?.type === "session_meta" &&
    meta?.cwd === checkout &&
    record(meta.source)?.subagent === undefined
  );
}

function matchesDispatch(
  agent: "claude" | "codex",
  entry: SessionEntry,
  dispatch: DispatchSession,
): boolean {
  const time = timestamp(entry.timestamp);
  if (
    time === undefined ||
    time < dispatch.start ||
    (dispatch.end !== undefined && time > dispatch.end)
  )
    return false;
  const message = userMessage(agent, entry, dispatch.checkout);
  if (message?.role !== "user") return false;
  return messageText(message).some((text) => {
    const lines = text.split(/\r?\n/);
    const boundary = lines.indexOf("=== TASK ===");
    if (boundary === -1) return false;
    const preamble = lines.slice(0, boundary);
    return (
      preamble.includes(`Your task ID is: ${dispatch.taskId}`) &&
      preamble.some(
        (line) =>
          line.includes(`--dispatch-id ${dispatch.dispatchId} `) ||
          line.endsWith(`--dispatch-id ${dispatch.dispatchId}`),
      )
    );
  });
}

function userMessage(
  agent: "claude" | "codex",
  entry: SessionEntry,
  checkout: string,
): SessionEntry | undefined {
  if (agent === "codex")
    return entry.type === "response_item" ? record(entry.payload) : undefined;
  if (
    entry.type !== "user" ||
    entry.cwd !== checkout ||
    entry.isSidechain === true
  )
    return undefined;
  return record(entry.message);
}
