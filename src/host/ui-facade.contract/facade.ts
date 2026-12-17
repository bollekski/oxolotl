import type { RunSettings } from "../user-settings.contract/index.ts";
import type { SkillService } from "./skills.ts";
// The UI facade: the one place that answers every request of the views and posts their events
// (docs/components.md, "ui-facade"). A transport, such as a host's plugin worker or a local
// server, hands it each request by name and forwards what it posts; a composition root builds
// it from the host contracts and the project's services below.

import type { AgentActivity } from "../../logic/agent-activity.contract/index.ts";
import type { AgentCatalog } from "../../logic/agent-catalog.contract/index.ts";
import type {
  AgentFocus,
  AgentFocusSources,
} from "../../logic/agent-focus.contract/index.ts";
import type { Evolution } from "../../logic/evolution.contract/index.ts";
import type {
  HookAction,
  Pipelines,
  Runs,
  Sessions,
} from "../../logic/pipeline.contract/index.ts";
import type { Runner } from "../../logic/runner.contract/index.ts";
import type { SessionObservation } from "../../logic/session-observation.contract/index.ts";
import type { Work } from "../../logic/work.contract/index.ts";
import type { JsonValue, UiState } from "../ui-state.contract/index.ts";
import type { UserSettings } from "../user-settings.contract/index.ts";
import type { Workspaces } from "../workspaces.contract/index.ts";
import type {
  IndexedRun,
  ProjectSettingsView,
  RunBranchState,
  UncommittedAnswer,
  WorkList,
} from "./index.ts";

export interface UiFacade {
  /** The name of every request the facade answers, as `requests` of the views name them. */
  readonly requests: readonly string[];
  /**
   * Answers the request `name` of a view with `input`; rejects with an error for the view when
   * `name` is none of `requests` or the input is malformed.
   */
  answer(name: string, input: unknown): Promise<unknown>;
  /** Asks whether the single sessions' terminals are still open; never rejects. */
  sweepSessions(): Promise<void>;
  /** What the host's status shows; does nothing on a host without the capability status. */
  readonly status: RunStatus;
}

/** The running run the host's status shows, or a failure in its place. */
export interface RunStatus {
  /** Reads the host and shows what changed. Never rejects. */
  refresh(): Promise<void>;
  /** Shows `message`, a cause and the next step, instead of the run until `clearFailure`. Never rejects. */
  showFailure(message: string): Promise<void>;
  /** Shows the run again. Never rejects. */
  clearFailure(): Promise<void>;
}

/** What the facade uses of the program that shows the views. */
export type ViewHost = {
  readonly workspaces: Workspaces;
  readonly uiState: UiState;
  readonly userSettings: UserSettings;
  /** The agents the user setting `agent` may name, each with the keys of its settings. */
  readonly agentSettings: AgentSettingKeys;
  /** Optional capability: brings a terminal to the front and opens files and views of the host; null where the host cannot. */
  readonly navigation: Navigation | null;
  /** Optional capability: shows the running run outside the views, such as in a status bar; null where the host cannot. */
  readonly status: StatusDisplay | null;
  /** Sends an event to every open view; fire and forget. */
  post(event: string, payload: JsonValue): void;
  /** Writes a line to the host's log, which a view shows on `plugin.log`. */
  log(message: string): void;
  /** The host's log of this program, newest line last. */
  readLog(): Promise<string>;
};

/** By agent: the key of its model's setting and of its effort's, null where it takes no effort. */
export type AgentSettingKeys = Readonly<
  Record<string, { readonly model: string; readonly effort: string | null }>
>;

/** What the host shows around the views. Refuses with an error that `isHostRefusal` accepts. */
export interface Navigation {
  /** Brings the terminal to the front; false when it did not come to the front, as when another focus won. */
  focusTerminal(terminal: string): Promise<boolean>;
  /** Opens `path`, relative to the workspace's folder, in the host's editor of that workspace. */
  openFile(workspaceId: string, path: string): Promise<void>;
  /** Opens the host's source control view, or closes it while it is open. */
  toggleSourceControl(): Promise<void>;
}

/** The run that runs now: its items, and the title of the task a worker holds, null while none does. */
export type RunningRun = { items: string[]; worked: string | null };

/** What the host's status shows: the running run, null while none runs, or why a step failed. */
export type StatusView =
  | { kind: "run"; run: RunningRun | null }
  | { kind: "failure"; message: string };

/** Where the host shows its status. */
export interface StatusDisplay {
  /** Shows `view`; rejects when the host refused or cannot show it. */
  show(view: StatusView): Promise<void>;
}

/** Whether an error says that the project's files cannot be read, in words for the user. */
export type IsUnreadableStore = (error: unknown) => error is Error;

/** Watching the work store of a project, or why it cannot be watched. */
export type WatchState =
  | { kind: "watching"; watchId: string }
  | { kind: "unwatched"; cause: string };

/** Starts watching the work store of `projectDir`, or renews the watch that runs. */
export type WatchWork = (projectDir: string) => Promise<WatchState>;

/** What the requirements page reads and changes of a project. */
export type RequirementsProject = {
  /** The folder of the work store, relative to the project. */
  workDir: string | null;
  work: Work;
  /** How many files of the work store differ from the last commit, or why the repository cannot tell. */
  uncommitted(): Promise<UncommittedAnswer>;
};

/** The project's services the facade calls, each for the project in a folder. */
export type ProjectServices = {
  runSettings: RunSettings;
  /** The work list of the project. */
  workList(projectDir: string): Promise<WorkList>;
  /** A watch factory: `changed` hears the project whose work store changed, once per burst. */
  watches(changed: (projectDir: string) => void): WatchWork;
  /** Where the user changes the work item or debt with this id, relative to the project. */
  locationOf(projectDir: string, id: string): Promise<string>;
  workOf(projectDir: string): Promise<Work>;
  requirementsOf(projectDir: string): Promise<RequirementsProject>;
  pipelinesOf(projectDir: string): Pipelines;
  runsOf(projectDir: string): Promise<Runs>;
  /** The runs of the project's checkout on its runner, wherever they were started. */
  recordedRunsOf(projectDir: string): Promise<IndexedRun[]>;
  actionsOf(projectDir: string, runId: string): Promise<HookAction[]>;
  sessionsOf(projectDir: string): Promise<Sessions>;
  runnerOf(projectDir: string): Runner;
  unmetInRun(
    projectDir: string,
    runId: string,
    items: string[],
  ): Promise<string[]>;
  runBranchState(projectDir: string, runId: string): Promise<RunBranchState>;
  evolutionOf(
    projectDir: string,
  ): Promise<Pick<Evolution, "coachStatus" | "startCoach">>;
  settingsOf(projectDir: string): Promise<ProjectSettingsView>;
  /** Installs the skill the operator starts with into the project, when the product brings it. */
  skills: SkillService;
  /** The first prompt of a companion that watches the session in this terminal. */
  companionPrompt(session: string): Promise<string>;
  /** How a brief calls the CLI. */
  cli(): string;
  /** The user's local time as `YYYY-MM-DD HH:MM`. */
  now(): string;
  /** What the product knows of the agents the runner starts. */
  agents: Pick<AgentCatalog, "modelsFor" | "skillInvocation">;
  focusOf(sources: AgentFocusSources): AgentFocus;
  observation: SessionObservation;
  /** The tool calls oxolotl's own hooks report from the agents, which place them on the map. */
  activity: AgentActivity;
  unreadable: IsUnreadableStore;
};

/** A host refused an action: `message` says why and `code` names the reason. */
export function isHostRefusal(
  error: unknown,
): error is Error & { code: string } {
  return (
    error instanceof Error && "code" in error && typeof error.code === "string"
  );
}
