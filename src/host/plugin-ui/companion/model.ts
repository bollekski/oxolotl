// What the page "Companion" decides without DOM: which agents a companion can watch, and which of
// them is chosen.
import type {
  LiveWork,
  WorkspaceAgent,
} from "../../ui-facade.contract/index.ts";

/** An agent session a companion can stand beside: it runs in a terminal the host names. */
export type WatchableSession = Pick<WorkspaceAgent, "title" | "agent"> & {
  terminal: string;
};

type LiveAgents = Extract<LiveWork, { kind: "live" }>["agents"];

export function watchableSessions(
  agents: Extract<LiveAgents, { kind: "agents" }>["agents"],
): WatchableSession[] {
  return agents.flatMap(({ terminal, title, agent }) =>
    terminal === null ? [] : [{ terminal, title, agent }],
  );
}

/** The session chosen before while it still runs, else the only one, else none. */
export function chosenSession(
  sessions: readonly WatchableSession[],
  before: string | null,
): WatchableSession | null {
  const kept = sessions.find(({ terminal }) => terminal === before);
  if (kept !== undefined) return kept;
  const [only, ...others] = sessions;
  return only !== undefined && others.length === 0 ? only : null;
}
