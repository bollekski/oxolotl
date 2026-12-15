import type {
  AgentCatalog,
  AgentSession,
  SessionSearch,
} from "../agent-catalog.contract/index.ts";
import type {
  Measured,
  TaskExecution,
  UserMessage,
} from "../runner.contract/index.ts";
import { isRecord } from "./hc.ts";
import { launchLabel } from "./sessions.ts";

// Usage and user messages of a task from the session file of its worker: each task has a session of
// its own, whose first prompt is the task's brief (docs/herdr-facts.md, "Session files").

/** The session a worker took a task in, and the brief that was its first prompt. */
export type WorkerSession = { session: string; brief: string };

/** What herdr-core still knows of the terminal a worker ran in. */
type WorkerTerminal = {
  agent: string;
  /** The model and effort the session started with; undefined leaves them to the agent. */
  model: string | undefined;
  effort: string | undefined;
  cwd: string;
  createdMs: number;
};

/** The session file of a task's worker and the record of the brief in it. */
type FoundSession = { session: AgentSession; brief: number; at: number };

/** Text hc types into a terminal: a message sent from another terminal, or a note about a child. */
const hcText = /^\s*<hc(?:\s[^>]*)?>[\s\S]*<\/hc>\s*$/;

export async function executionOf(
  agents: AgentCatalog,
  worker: WorkerSession,
  terminal: Record<string, unknown> | null,
): Promise<TaskExecution> {
  const known = workerTerminal(worker.session, terminal);
  if ("unavailable" in known) return unavailableExecution(known, known);
  const found = await sessionOf(agents, known, worker.brief);
  if ("unavailable" in found) return unavailableExecution(known.agent, found);
  const { session, brief, at } = found;
  const usage = session.usage(brief, undefined);
  const end = session.lastAt;
  return {
    agent: known.agent,
    model: usage.model ??
      known.model ?? {
        unavailable: "neither the session file nor the launch names a model",
      },
    effort: known.effort ??
      usage.effort ?? {
        unavailable: "neither the launch nor the session file names an effort",
      },
    inputTokens: usage.inputTokens,
    outputTokens: usage.outputTokens,
    cacheReadTokens: usage.cacheReadTokens,
    cacheWriteTokens: usage.cacheWriteTokens,
    cost: usage.cost,
    durationMs:
      end === undefined || end < at
        ? { unavailable: "the session file names no time after the brief" }
        : end - at,
    userMessages: typedMessages(session, brief).length,
  };
}

export async function messagesOf(
  agents: AgentCatalog,
  worker: WorkerSession,
  terminal: Record<string, unknown> | null,
): Promise<Measured<UserMessage[]>> {
  const known = workerTerminal(worker.session, terminal);
  if ("unavailable" in known) return known;
  const found = await sessionOf(agents, known, worker.brief);
  return "unavailable" in found
    ? found
    : typedMessages(found.session, found.brief);
}

function typedMessages(session: AgentSession, brief: number): UserMessage[] {
  return session
    .typedMessages(brief + 1, undefined)
    .filter(({ text }) => !hcText.test(text));
}

function unavailableExecution(
  agent: Measured<string>,
  { unavailable }: { unavailable: string },
): TaskExecution {
  const missing = { unavailable };
  return {
    agent,
    model: missing,
    effort: missing,
    inputTokens: missing,
    outputTokens: missing,
    cacheReadTokens: missing,
    cacheWriteTokens: missing,
    cost: missing,
    durationMs: missing,
    userMessages: missing,
  };
}

function workerTerminal(
  session: string,
  terminal: Record<string, unknown> | null,
): WorkerTerminal | { unavailable: string } {
  if (terminal === null)
    return {
      unavailable: `herdr-core no longer knows the worker's terminal ${session}`,
    };
  const labels = isRecord(terminal.labels) ? terminal.labels : {};
  const label = (key: string) =>
    typeof labels[key] === "string" ? labels[key] : undefined;
  const agent = label(launchLabel.agent);
  const { cwd, created_ms: createdMs } = terminal;
  if (agent === undefined)
    return {
      unavailable: `the terminal ${session} carries no label ${launchLabel.agent}`,
    };
  if (typeof cwd !== "string" || typeof createdMs !== "number")
    return {
      unavailable: `herdr-core reports no folder or start time of ${session}`,
    };
  return {
    agent,
    model: label(launchLabel.model),
    effort: label(launchLabel.effort),
    cwd,
    createdMs,
  };
}

/**
 * The text of the brief that the session file holds as it is: an agent records a skill call on the
 * brief's first line in a form of its own (claude: `<command-args>` after the command), so the
 * mark leaves that line out.
 */
function briefMark(brief: string): string {
  const [first = "", ...rest] = brief.trim().split("\n");
  const after = rest.join("\n").trim();
  return /^[/$][\w:-]+$/.test(first.trim()) && after !== ""
    ? after
    : brief.trim();
}

async function sessionOf(
  agents: AgentCatalog,
  { agent, cwd, createdMs }: WorkerTerminal,
  brief: string,
): Promise<FoundSession | { unavailable: string }> {
  const files = agents.sessionsOf(agent);
  if (files === null)
    return {
      unavailable: `the agent catalog reads no session files of ${agent}`,
    };
  const search: SessionSearch = {
    checkout: cwd,
    since: createdMs,
    mentions: [],
  };
  const found: FoundSession[] = [];
  try {
    for await (const session of files.find(search)) {
      const prompt = session.prompts.find(
        ({ at, texts }) =>
          at !== undefined &&
          at >= createdMs &&
          texts.join("\n").includes(briefMark(brief)),
      );
      if (prompt?.at !== undefined)
        found.push({ session, brief: prompt.record, at: prompt.at });
    }
  } catch (error) {
    const code =
      error instanceof Error && "code" in error ? String(error.code) : null;
    if (code === null) throw error;
    return {
      unavailable: `could not read the session files of ${agent} (${code})`,
    };
  }
  if (found.length > 1)
    return {
      unavailable: `more than one session of ${agent} under ${files.folders(search).join(", ")} starts with the task's brief`,
    };
  return (
    found[0] ?? {
      unavailable: `no session file of ${agent} that starts with the task's brief under ${files.folders(search).join(", ")}`,
    }
  );
}
