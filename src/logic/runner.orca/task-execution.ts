import { isAbsolute } from "node:path";
import type {
  AgentCatalog,
  AgentSessions,
} from "../agent-catalog.contract/index.ts";
import type {
  Measured,
  TaskExecution,
  UserMessage,
} from "../runner.contract/index.ts";
import {
  type DispatchSession,
  sessionMessages,
  sessionUsage,
} from "./session-usage.ts";
import {
  missingUsage,
  record,
  type SessionUsage,
  text,
  timestamp,
  unavailable,
} from "./usage-record.ts";

type DispatchIdentity = Pick<
  DispatchSession,
  "taskId" | "dispatchId" | "checkout"
>;

export async function executionOf(
  agents: AgentCatalog,
  details: unknown,
  identity: DispatchIdentity,
): Promise<TaskExecution> {
  const dispatch = record(record(details)?.dispatch);
  const worker = record(record(details)?.worker);
  const launch = record(record(worker?.startOptions)?.launch);
  const settings = record(launch?.effective);
  const provider = record(record(record(details)?.projection)?.provider);
  const agent = agentOf(details);
  const model = text(settings?.model) ?? text(provider?.model);
  const effort = text(settings?.effort);
  const sessions = agent === undefined ? null : agents.sessionsOf(agent);
  if (agent === undefined || sessions === null) {
    const reason =
      agent === undefined
        ? "runner did not report the agent"
        : "agent has no usage adapter";
    return {
      agent: agent ?? unavailable(reason),
      model: model ?? unavailable("runner did not report the model"),
      effort: effort ?? unavailable("runner did not report the effort"),
      ...missingUsage(reason),
      durationMs: unavailable(reason),
    };
  }
  const start = timestamp(dispatch?.dispatchedAt);
  const end = timestamp(dispatch?.completedAt);
  const usage = await usageOf(details, identity, sessions);
  return {
    ...usage,
    agent,
    model:
      model ??
      usage.model ??
      unavailable("no model recorded for the execution"),
    effort:
      effort ??
      usage.effort ??
      unavailable("no effort recorded for the execution"),
    durationMs:
      start !== undefined && end !== undefined && end >= start
        ? end - start
        : unavailable(
            "runner did not report dispatch start and completion times",
          ),
  };
}

function workerCheckout(details: unknown): string | undefined {
  const result = record(details);
  const livePath = text(record(result?.terminal)?.worktreePath);
  if (livePath !== undefined) return livePath;
  const worktree = text(record(result?.worker)?.worktreeId);
  const split = worktree?.indexOf("::");
  if (worktree === undefined || split === undefined || split === -1)
    return undefined;
  const path = worktree.slice(split + 2);
  return isAbsolute(path) ? path : undefined;
}

async function usageOf(
  details: unknown,
  identity: DispatchIdentity,
  sessions: AgentSessions,
): Promise<SessionUsage> {
  const session = localSession(details, identity);
  return "unavailable" in session
    ? missingUsage(session.unavailable)
    : sessionUsage(sessions, session);
}

/** The user's messages in the session of the dispatch, from its prompt to the next one or the end. */
export async function messagesOf(
  agents: AgentCatalog,
  details: unknown,
  identity: DispatchIdentity,
): Promise<Measured<UserMessage[]>> {
  const agent = agentOf(details);
  if (agent === undefined)
    return unavailable("runner did not report the agent");
  const sessions = agents.sessionsOf(agent);
  if (sessions === null)
    return unavailable(`agent ${agent} has no session adapter`);
  const session = localSession(details, identity);
  return "unavailable" in session
    ? session
    : sessionMessages(sessions, session);
}

function agentOf(details: unknown): string | undefined {
  const launch = record(
    record(record(record(details)?.worker)?.startOptions)?.launch,
  );
  const provider = record(record(record(details)?.projection)?.provider);
  return text(record(launch?.effective)?.agent) ?? text(provider?.id);
}

/** Where and when the dispatch's session ran, when it ran on this host and the runner reports its start. */
function localSession(
  details: unknown,
  identity: DispatchIdentity,
): DispatchSession | { unavailable: string } {
  const dispatch = record(record(details)?.dispatch);
  if (record(dispatch?.hostScope)?.kind !== "local")
    return unavailable(
      "session is on another execution host or its host is unknown",
    );
  const start = timestamp(dispatch?.dispatchedAt);
  if (start === undefined)
    return unavailable("runner did not report the dispatch start time");
  return {
    ...identity,
    checkout: workerCheckout(details) ?? identity.checkout,
    start,
    end: timestamp(dispatch?.completedAt),
  };
}
