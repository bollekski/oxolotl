// What the editor and the worker say about the map (work.live): the badges at the stars and the
// agents of the workspace.

import type { AgentState } from "../../logic/agent-focus.contract/index.ts";
import type { WorkspaceProblem } from "./project.ts";

export type { AgentState };

/** A worker of a run at work: it holds a task of the story's run now. */
export type RunWorker = {
  story: string;
  /** The step of the task in the pipeline, such as `build`. */
  step: string;
  /** The step's agent, by the name a pipeline role takes. */
  agent: string;
  /** The terminal the worker runs in, for `terminal.focus` and `terminal.peek`. */
  terminal: string;
  /** The host's state of that terminal, null while the host lists no agent in it. */
  state: AgentState | null;
};

/** An agent the host runs in the project's workspace; null where the host does not name it. */
export type WorkspaceAgent = {
  terminal: string | null;
  title: string | null;
  agent: string | null;
  state: AgentState;
  /** The work item the agent's current or last turn named first, null before any turn named one. */
  focus: string | null;
  /** Why the agent's current turn cannot place it, null when it can. */
  focusError: string | null;
};

/** `work.live`: the workers of runs and the agents of the workspace, each with its own failure. */
export type LiveWork =
  | {
      kind: "live";
      workers:
        | { kind: "workers"; workers: RunWorker[] }
        | { kind: "error"; cause: string };
      agents:
        | { kind: "agents"; agents: WorkspaceAgent[] }
        | { kind: "error"; cause: string };
    }
  | { kind: "no-workspace"; problem: WorkspaceProblem };
