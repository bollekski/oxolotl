// Session observation through Orca's host API inside the plugin worker (docs/orca-facts.md):
// agents.list, terminal.list, terminal.read and terminal.focus, the event agent.status.changed and
// the hook agent.tool.after.
import {
  ObservationDeniedError,
  type ObservedAgent,
  type ObservedState,
  type SessionObservation,
  SessionObservationError,
  type TerminalLines,
  type TerminalListing,
} from "../session-observation.contract/index.ts";

/** An agent `agents.list` names; null fields Orca does not know. */
type ListedAgent = {
  terminalId: string | null;
  title: string | null;
  agent: string | null;
  state: ObservedState;
  stateStartedAt: number;
  /** The orchestration task the agent works on while its dispatch is open. */
  task?: { title: string } | null;
};

/** The part of the plugin worker's API this observation uses, as Orca's typings describe it. */
export interface OrcaObservedWorker {
  readonly host: {
    call(
      method: "agents.list",
      params: { workspaceId: string },
    ): Promise<{ agents: ListedAgent[] }>;
    call(
      method: "terminal.list",
      params: { workspaceId: string },
    ): Promise<{ terminals: { id: string }[]; truncated: boolean }>;
    call(
      method: "terminal.focus",
      params: { terminalId: string },
    ): Promise<{ focused: boolean }>;
    call(
      method: "terminal.read",
      params: { terminalId: string; maxLines: number },
    ): Promise<TerminalLines>;
  };
  readonly events: {
    on(
      event: "agent.status.changed",
      handler: (payload: {
        terminalId?: string;
        workspaceListId?: string;
        state: ObservedState;
      }) => void | Promise<void>,
    ): unknown;
  };
  readonly hooks: {
    on(
      hook: "agent.tool.after",
      handler: (event: { terminalId?: string; input: unknown }) => void,
    ): unknown;
  };
}

/** Host error codes of a capability the manifest lacks or the user has not approved. */
const DENIED = ["capability_denied", "consent_required"];

export function createOrcaSessionObservation(
  orca: OrcaObservedWorker,
): SessionObservation {
  return {
    agents: (workspaceId) =>
      refusable(async () => {
        const { agents } = await orca.host.call("agents.list", { workspaceId });
        return agents.map(observed);
      }),
    terminals: (workspaceId) =>
      refusable(async (): Promise<TerminalListing> => {
        const { terminals, truncated } = await orca.host.call("terminal.list", {
          workspaceId,
        });
        return { terminals: terminals.map(({ id }) => id), truncated };
      }),
    read: (terminalId, maxLines) =>
      refusable(async () => {
        const { lines, truncated } = await orca.host.call("terminal.read", {
          terminalId,
          maxLines,
        });
        return { lines, truncated };
      }),
    focus: (terminalId) =>
      refusable(
        async () =>
          (await orca.host.call("terminal.focus", { terminalId })).focused,
      ),
    onStateChange(listener) {
      orca.events.on("agent.status.changed", (event) =>
        listener({
          terminal: event.terminalId ?? null,
          workspace: event.workspaceListId ?? null,
          state: event.state,
        }),
      );
    },
    onToolCall(listener) {
      orca.hooks.on("agent.tool.after", ({ terminalId, input }) => {
        if (terminalId !== undefined) listener({ terminal: terminalId, input });
      });
    },
  };
}

function observed({
  terminalId,
  title,
  agent,
  state,
  stateStartedAt,
  task,
}: ListedAgent): ObservedAgent {
  return {
    terminal: terminalId,
    title,
    agent,
    state,
    stateStartedAt,
    task: task?.title ?? null,
  };
}

/** The answer of a host call; Orca's refusal becomes the contract's error with Orca's message. */
async function refusable<Answer>(call: () => Promise<Answer>): Promise<Answer> {
  try {
    return await call();
  } catch (error) {
    if (!isHostRefusal(error)) throw error;
    if (DENIED.includes(error.code))
      throw new ObservationDeniedError(error.message, { cause: error });
    throw new SessionObservationError(error.message, { cause: error });
  }
}

/** Orca refused a host call; it says why in `message` and names the reason in `code`. */
function isHostRefusal(error: unknown): error is Error & { code: string } {
  return (
    error instanceof Error && "code" in error && typeof error.code === "string"
  );
}
