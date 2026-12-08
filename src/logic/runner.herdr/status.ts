import { changedAnswer, isRecord } from "./hc.ts";

// What herdr-core says of a terminal and the agent in it (docs/herdr-facts.md, "Waiting for
// agents"). Runner and session observation read it here, so both understand a status alike.

/**
 * An agent's status as oxolotl reads herdr-core's `status.state`. herdr-core also reports
 * `error` (OSC 7501); it counts as `blocked`, since the agent stopped and needs the user.
 */
export type AgentStatus = "working" | "blocked" | "done" | "idle";

/** An agent's status with the record herdr-core reported it in. */
export type ReportedStatus = {
  status: AgentStatus;
  reported: Record<string, unknown>;
};

/** A terminal record of `hc get` or of the snapshot of `hc events`. */
export type TerminalStatus =
  | { kind: "finished" }
  /** `agent` is null while no status is reported: a shell, or an agent before its first report. */
  | { kind: "live"; agent: ReportedStatus | null };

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
  return { kind: "live", agent: reportedStatusOf(terminal.status, command) };
}

/**
 * The status in a terminal record or a status event of `hc events`: null when none is reported,
 * the documented null included; anything but a record with a known `state` throws.
 */
export function reportedStatusOf(
  reported: unknown,
  command: string,
): ReportedStatus | null {
  if (reported === null || reported === undefined) return null;
  if (!isRecord(reported))
    throw changedAnswer(
      command,
      `an agent status record (got ${JSON.stringify(reported)})`,
    );
  return { status: agentStatusOf(reported.state, command), reported };
}

function agentStatusOf(state: unknown, command: string): AgentStatus {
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
