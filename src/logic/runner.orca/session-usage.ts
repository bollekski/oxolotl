import { readdir, readFile, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Measured, UserMessage } from "../runner.contract/index.ts";
import { claudeUsage } from "./usage-claude.ts";
import { codexUsage } from "./usage-codex.ts";
import {
  messageText,
  missingUsage,
  record,
  type SessionUsage,
  timestamp,
  unavailable,
} from "./usage-record.ts";
import { typedMessages } from "./user-messages.ts";

export type DispatchSession = {
  taskId: string;
  dispatchId: string;
  checkout: string;
  start: number;
  end: number | undefined;
};

type SessionEntry = Record<string, unknown>;

/** The worker's session of a dispatch and the index of the dispatch prompt in it. */
type FoundSession = { entries: SessionEntry[]; start: number };

/** Orca puts the task and dispatch identifiers in the user prompt of the actual worker. */
export async function sessionUsage(
  agent: "claude" | "codex",
  dispatch: DispatchSession,
): Promise<SessionUsage> {
  const session = await findSession(agent, dispatch);
  if ("unavailable" in session) return missingUsage(session.unavailable);
  const { entries, start } = session;
  const userMessages = typedMessages(agent, entries.slice(start + 1)).filter(
    ({ at }) => dispatch.end === undefined || Date.parse(at) <= dispatch.end,
  ).length;
  return agent === "claude"
    ? { ...claudeUsage(entries, start, dispatch.end), userMessages }
    : { ...codexUsage(entries, start, dispatch.end), userMessages };
}

/**
 * The messages the user typed into the session of a dispatch, from its prompt up to the next
 * dispatch prompt in the same session or the session's end: a message after the task reported done
 * belongs to it too.
 */
export async function sessionMessages(
  agent: "claude" | "codex",
  dispatch: DispatchSession,
): Promise<Measured<UserMessage[]>> {
  const session = await findSession(agent, dispatch);
  if ("unavailable" in session) return session;
  const { entries, start } = session;
  const next = entries.findIndex(
    (entry, index) =>
      index > start &&
      dispatchPromptOf(agent, entry, dispatch.checkout) !== undefined,
  );
  return typedMessages(
    agent,
    entries.slice(start + 1, next === -1 ? undefined : next),
  );
}

async function findSession(
  agent: "claude" | "codex",
  dispatch: DispatchSession,
): Promise<FoundSession | { unavailable: string }> {
  try {
    return await readSession(agent, dispatch);
  } catch (error) {
    const code =
      error instanceof Error && "code" in error ? String(error.code) : null;
    if (code === null) throw error;
    return unavailable(`could not read local session records (${code})`);
  }
}

async function readSession(
  agent: "claude" | "codex",
  dispatch: DispatchSession,
): Promise<FoundSession | { unavailable: string }> {
  let found: FoundSession | undefined;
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
        return unavailable("more than one local session matches the dispatch");
      found = { entries, start };
    }
  }
  return (
    found ?? unavailable("runner found no local session matching the dispatch")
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
  const preamble = dispatchPromptOf(agent, entry, dispatch.checkout);
  if (preamble === undefined) return false;
  return (
    preamble.includes(`Your task ID is: ${dispatch.taskId}`) &&
    preamble.some(
      (line) =>
        line.includes(`--dispatch-id ${dispatch.dispatchId} `) ||
        line.endsWith(`--dispatch-id ${dispatch.dispatchId}`),
    )
  );
}

/** The lines before `=== TASK ===` when the entry is a dispatch prompt of Orca. */
function dispatchPromptOf(
  agent: "claude" | "codex",
  entry: SessionEntry,
  checkout: string,
): string[] | undefined {
  const message = userMessage(agent, entry, checkout);
  if (message?.role !== "user") return undefined;
  for (const text of messageText(message)) {
    const lines = text.split(/\r?\n/);
    const boundary = lines.indexOf("=== TASK ===");
    if (boundary === -1) continue;
    const preamble = lines.slice(0, boundary);
    if (preamble.some((line) => line.startsWith("Your task ID is: ")))
      return preamble;
  }
  return undefined;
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
