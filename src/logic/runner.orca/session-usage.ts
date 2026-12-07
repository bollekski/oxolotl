import type {
  AgentSession,
  AgentSessions,
  SessionPrompt,
} from "../agent-catalog.contract/index.ts";
import type { Measured, UserMessage } from "../runner.contract/index.ts";
import {
  missingUsage,
  type SessionUsage,
  unavailable,
} from "./usage-record.ts";

export type DispatchSession = {
  taskId: string;
  dispatchId: string;
  checkout: string;
  start: number;
  end: number | undefined;
};

/** The worker's session of a dispatch and the record of the dispatch prompt in it. */
type FoundSession = { session: AgentSession; start: number };

/** Orca puts the task and dispatch identifiers in the user prompt of the actual worker. */
export async function sessionUsage(
  sessions: AgentSessions,
  dispatch: DispatchSession,
): Promise<SessionUsage> {
  const found = await findSession(sessions, dispatch);
  if ("unavailable" in found) return missingUsage(found.unavailable);
  const { session, start } = found;
  const userMessages = session
    .typedMessages(start + 1, undefined)
    .filter(
      ({ at }) => dispatch.end === undefined || Date.parse(at) <= dispatch.end,
    ).length;
  return { ...session.usage(start, dispatch.end), userMessages };
}

/**
 * The messages the user typed into the session of a dispatch, from its prompt up to the next
 * dispatch prompt in the same session or the session's end: a message after the task reported done
 * belongs to it too.
 */
export async function sessionMessages(
  sessions: AgentSessions,
  dispatch: DispatchSession,
): Promise<Measured<UserMessage[]>> {
  const found = await findSession(sessions, dispatch);
  if ("unavailable" in found) return found;
  const { session, start } = found;
  const next = session.prompts.find(
    (prompt) =>
      prompt.record > start && dispatchPreamble(prompt.texts) !== undefined,
  );
  return session.typedMessages(start + 1, next?.record);
}

async function findSession(
  sessions: AgentSessions,
  dispatch: DispatchSession,
): Promise<FoundSession | { unavailable: string }> {
  try {
    return await readSession(sessions, dispatch);
  } catch (error) {
    const code =
      error instanceof Error && "code" in error ? String(error.code) : null;
    if (code === null) throw error;
    return unavailable(`could not read local session records (${code})`);
  }
}

async function readSession(
  sessions: AgentSessions,
  dispatch: DispatchSession,
): Promise<FoundSession | { unavailable: string }> {
  let found: FoundSession | undefined;
  const search = {
    checkout: dispatch.checkout,
    since: dispatch.start,
    mentions: [
      `Your task ID is: ${dispatch.taskId}`,
      `--dispatch-id ${dispatch.dispatchId}`,
    ],
  };
  for await (const session of sessions.find(search)) {
    const start = session.prompts.find((prompt) =>
      matchesDispatch(prompt, dispatch),
    );
    if (start === undefined) continue;
    if (found !== undefined)
      return unavailable("more than one local session matches the dispatch");
    found = { session, start: start.record };
  }
  return (
    found ?? unavailable("runner found no local session matching the dispatch")
  );
}

function matchesDispatch(
  prompt: SessionPrompt,
  dispatch: DispatchSession,
): boolean {
  const time = prompt.at;
  if (
    time === undefined ||
    time < dispatch.start ||
    (dispatch.end !== undefined && time > dispatch.end)
  )
    return false;
  const preamble = dispatchPreamble(prompt.texts);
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

/** The lines before `=== TASK ===` when the prompt is a dispatch prompt of Orca. */
function dispatchPreamble(texts: string[]): string[] | undefined {
  for (const text of texts) {
    const lines = text.split(/\r?\n/);
    const boundary = lines.indexOf("=== TASK ===");
    if (boundary === -1) continue;
    const preamble = lines.slice(0, boundary);
    if (preamble.some((line) => line.startsWith("Your task ID is: ")))
      return preamble;
  }
  return undefined;
}
