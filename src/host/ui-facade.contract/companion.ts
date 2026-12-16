// What the page "Companion" and the host's program say: starting a companion beside a running
// session. The sessions to choose from come from `work.live`.
import {
  type ProjectRequest,
  parseProjectRequest,
  type WorkspaceProblem,
} from "./project.ts";
import type { SettingFault } from "./requirements.ts";

export const companionRequests = { launch: "companion.launch" } as const;

/** `companion.launch`: the terminal of the session to watch. */
export type CompanionRequest = ProjectRequest & { session: string };

export type CompanionLaunched =
  /** `beside` is false when the companion opened in a tab of its own. */
  | { kind: "launched"; beside: boolean }
  /** The session has ended, or no agent runs in its terminal any more. */
  | { kind: "session-ended" }
  | { kind: "setting"; fault: SettingFault }
  | { kind: "error"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** Parses the input of `companion.launch`; throws with the input it got for anything else. */
export function parseCompanionRequest(input: unknown): CompanionRequest {
  const { project } = parseProjectRequest(input);
  const { session } = input as { session?: unknown };
  if (typeof session !== "string" || session === "")
    throw new Error(
      `companion.launch needs {"project", "session": <terminal>}, got ${JSON.stringify(input)}. Send the terminal of a running session.`,
    );
  return { project, session };
}
