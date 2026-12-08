import { changedAnswer, isRecord } from "./hc.ts";

// What herdr-core says of a terminal and the agent in it (docs/herdr-facts.md, "Waiting for
// agents"). Runner and session observation read it here, so both understand a status alike.

/** An agent's status as herdr-core reports it in `status.state`. */
export type AgentStatus = "working" | "blocked" | "done" | "idle";

/** A terminal record of `hc get` or of the snapshot of `hc events`. */
export type TerminalStatus =
  | { kind: "finished" }
  /** No status: a shell, or an agent before its first report or right after a dialog. */
  | { kind: "live"; status: null }
  | { kind: "live"; status: AgentStatus; reported: Record<string, unknown> };

/** The terminal's status; `command` names the hc command that answered the record. */
export function terminalStatusOf(
  terminal: Record<string, unknown>,
  command: string,
): TerminalStatus {
  if (terminal.state === "finished") return { kind: "finished" };
  if (terminal.state !== "live")
    throw changedAnswer(
      command,
      `a known terminal state (got ${String(terminal.state)})`,
    );
  const reported = terminal.status;
  if (reported === null || reported === undefined)
    return { kind: "live", status: null };
  if (!isRecord(reported))
    throw changedAnswer(
      command,
      `an agent status record (got ${JSON.stringify(reported)})`,
    );
  return {
    kind: "live",
    status: agentStatusOf(reported.state, command),
    reported,
  };
}

/** The agent status of `status.state`, in a terminal record or a status event of `hc events`. */
export function agentStatusOf(state: unknown, command: string): AgentStatus {
  switch (state) {
    case "working":
    case "blocked":
    case "done":
    case "idle":
      return state;
    case "error":
      return "blocked";
    default:
      throw changedAnswer(
        command,
        `a known agent status (got ${JSON.stringify(state)})`,
      );
  }
}
