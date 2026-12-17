// The runs as the editor and the worker exchange them: the list and status of runs, merging a run,
// and for "Compose run" what may run, its start conditions, the runs a start would make, an entry's
// text and the start itself.
import type {
  HookAction,
  PipelineFinding,
  PlannedRun,
  RunPoint,
  RunRequest,
  SetupOverride,
  StepKind,
} from "../../logic/pipeline.contract/index.ts";
import type { RunTask } from "../../logic/runner.contract/index.ts";
import type { Delivery, Disposition } from "../../logic/work.contract/index.ts";
import type { AgentOffers } from "./pipelines.ts";
import {
  type ProjectRequest,
  parseProjectRequest,
  type WorkspaceProblem,
} from "./project.ts";
import {
  type SkillConfirmation,
  type SkillDecision,
  skillConfirmation,
} from "./skills.ts";

export const runsRequests = {
  runsList: "runs.list",
  boardRuns: "runs.board",
  runsPoints: "runs.points",
  runsActions: "runs.actions",
  runsNow: "runs.now",
  runsMerge: "runs.merge",
  runsStart: "runs.start",
  runsOffer: "runs.offer",
  runsCheck: "runs.check",
  runsPreview: "runs.preview",
  runsRead: "runs.read",
} as const;

/** How many runs `runs.list` answers at most, the newest ones. */
export const LISTED_RUNS = 10;

/** A run of the project, as the index in the UI state keeps it. */
export type IndexedRun = {
  runId: string;
  /** The ids of the run's items, in the order it works them. */
  items: string[];
  /** The pipeline the run follows. */
  pipeline: string;
  /** Whether it works in a worktree of its own, which `runs.merge` merges. */
  worktree: boolean;
  /** The runner's handle of the coordinator's terminal, for `terminal.focus`. */
  coordinator: string;
  /** When it was started, ISO 8601. */
  started: string;
  /** Whether `runs.merge` merged it. */
  merged: boolean;
  /** Present once the coordinator closed and no worker held a task. May include open tasks. */
  finalTasks?: RunTask[];
};

export type RunActionEvent = HookAction["event"];

export type RunActions =
  | { kind: "actions"; actions: HookAction[] }
  | { kind: "error"; cause: string };

export type RunActionsAnswer =
  | RunActions
  | { kind: "no-workspace"; problem: WorkspaceProblem };

export type RunPoints =
  | { kind: "points"; points: RunPoint[] }
  | { kind: "error"; cause: string };

export type RunPointsAnswer =
  | RunPoints
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** A run's branch towards its base; `gone` once it is deleted. */
export type RunBranchState = "merged" | "unmerged" | "gone";

/** The current status of an indexed run. */
export type RunNow =
  | {
      kind: "known";
      tasks: RunTask[];
      coordinatorClosed: boolean;
      /** Present once a finished worktree run's branch is in its base, merged here or elsewhere. */
      merged?: true;
      /** Present once a finished worktree run's branch is deleted, so nothing is left to merge. */
      branchGone?: true;
    }
  /** The runner holds no such run any more. */
  | { kind: "unknown" }
  | { kind: "unreadable"; cause: string };

/** Only a completed worktree run whose branch still exists outside the base needs a merge. */
export function awaitsMerge(run: IndexedRun, now: RunNow) {
  return (
    run.worktree &&
    !run.merged &&
    now.kind === "known" &&
    !now.merged &&
    !now.branchGone &&
    now.coordinatorClosed &&
    now.tasks.length > 0 &&
    now.tasks.every((task) => task.state === "completed")
  );
}

export type BoardRun = IndexedRun & {
  now: RunNow;
  starts: Record<string, number>;
  unmet: string[];
};
export type BoardRuns =
  | { kind: "runs"; runs: BoardRun[] }
  | { kind: "error"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** `runs.now`: the status of one indexed run in the project. */
export type RunNowAnswer =
  | RunNow
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** `runs.list`: the newest runs of the project, newest first. */
export type RunsList =
  | {
      kind: "runs";
      runs: IndexedRun[];
      /** The titles of the project's work items, todos and debts, by id. */
      titles: Record<string, string>;
      /** Why `titles` is empty although the project has files; null when they were read. */
      titlesError: string | null;
    }
  | { kind: "error"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** The indexed run to read or merge. */
type RunInProject = ProjectRequest & { runId: string };

/** `runs.merge`: merged, the files in conflict (nothing changed), or why nothing was tried. */
export type RunMerge =
  | { kind: "merged"; branch: string; base: string }
  | { kind: "conflict"; branch: string; base: string; files: string[] }
  | { kind: "refused"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** `runs.start`: any run `Runs.start` takes. */
type RunsStartRequest = ProjectRequest &
  RunRequest & { confirmation?: SkillConfirmation };

/** `runs.start`: the first of the runs that started, one per group of independent items, or why none did. */
export type RunsStarted =
  | SkillDecision
  | { kind: "started"; runId: string }
  | {
      kind: "refused";
      /** The project's work, pipeline or files rule out the run, such as a story outside the frontier or a file that does not parse. */
      cause: string;
    }
  | {
      kind: "runner-failed";
      /** The runner's own code for its refusal, such as `consent_required`; null when it gave none. */
      code: string | null;
      cause: string;
    }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

type OfferedType = "feature" | "story" | "bug" | "todo" | "debt";

/** An entry "Compose run" offers; a feature only heads the stories and bugs below it. */
export type OfferedItem = {
  id: string;
  type: OfferedType;
  title: string;
  parent: string | null;
  /** Whether it waits for another item now; it may still run listed after its blockers. */
  blocked: boolean;
  /** For a todo, the day from which it is due, YYYY-MM-DD; else null. */
  due: string | null;
};

/**
 * `runs.offer`: the open stories and bugs with the features above them, the open todos and debts,
 * the pipelines to pick from, and the installed agents with the models and efforts to offer.
 */
export type RunsOffer =
  | {
      kind: "offer";
      worktree: boolean;
      items: OfferedItem[];
      pipelines: string[];
      agents: AgentOffers;
    }
  | { kind: "error"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** `runs.check`: the selection and the pipeline whose start conditions to name. */
type RunsCheckRequest = ProjectRequest & {
  items: string[];
  pipeline: string;
};

/** Why an id cannot run at its place in the selection. */
export type ItemObstacle =
  /** No open story, bug, todo or debt has the id. */
  | { kind: "closed" }
  | { kind: "delivery"; delivery: Delivery }
  /** Blockers that are not listed before it. */
  | { kind: "blocked"; by: string[] }
  | { kind: "disposition"; disposition: Disposition }
  /** Left out of the frontier for no reason above. */
  | { kind: "outside" };

/** Who works a step: its agent, else the runner's default one; null model or effort leaves it to the agent. */
export type StepWorker = {
  id: string;
  agent: string;
  model: string | null;
  effort: string | null;
};

export type PipelineCheck =
  | {
      kind: "ok";
      /** In dep order; `first` marks the step every item gets. */
      steps: (StepWorker & { kind: StepKind; first: boolean })[];
      /** The step of the fix rounds; null for a pipeline without them. */
      fix: StepWorker | null;
    }
  | { kind: "findings"; findings: PipelineFinding[] }
  | { kind: "error"; cause: string };

/** `runs.check`: the pipeline, and every id of the selection in its order. */
export type RunsCheck =
  | {
      kind: "checks";
      pipeline: PipelineCheck;
      items: { id: string; obstacle: ItemObstacle | null }[];
    }
  | { kind: "error"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** `runs.preview`: the parts of a start that decide which runs it makes. */
type RunsPreviewRequest = ProjectRequest &
  Pick<RunRequest, "items" | "worktree" | "parallel" | "max">;

export type { PlannedRun };

/** `runs.preview`: the runs `runs.start` would make of the selection now, in its order. */
export type RunsPreview =
  | { kind: "preview"; runs: PlannedRun[] }
  | { kind: "error"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** `runs.read`: the story, bug, todo or debt whose text the page shows. */
type RunsReadRequest = ProjectRequest & { id: string };

/** `runs.read`: the text below the entry's title. */
export type RunsRead =
  | { kind: "text"; text: string }
  | { kind: "error"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

const isId = (value: unknown): value is string =>
  typeof value === "string" && value !== "";

const isIds = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(isId);

const isIdsByStep = (value: unknown): value is Record<string, string[]> =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  Object.values(value).every(isIds);

const isTextOrNull = (value: unknown): value is string | null =>
  value === null || (typeof value === "string" && value.trim() !== "");

const isSetup = (value: unknown): value is SetupOverride =>
  typeof value === "object" &&
  value !== null &&
  isTextOrNull((value as Record<string, unknown>).agent) &&
  isTextOrNull((value as Record<string, unknown>).model) &&
  isTextOrNull((value as Record<string, unknown>).effort);

const isSetupsByStep = (value: unknown): value is RunRequest["setups"] =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  Object.values(value).every(isSetup);

/** Only the fields of a setup, whatever else its input carried. */
const setupOf = ({ agent, model, effort }: SetupOverride): SetupOverride => ({
  agent,
  model,
  effort,
});

/** The fields of a request's input; throws like parseProjectRequest for a missing project. */
function fieldsOf(input: unknown): ProjectRequest & Record<string, unknown> {
  const { project } = parseProjectRequest(input);
  return { ...(input as Record<string, unknown>), project };
}

function parseRunInProject(
  input: unknown,
  method:
    | typeof runsRequests.runsActions
    | typeof runsRequests.runsPoints
    | typeof runsRequests.runsMerge
    | typeof runsRequests.runsNow,
): RunInProject {
  const { project, runId } = fieldsOf(input);
  if (!isId(runId))
    throw new Error(
      `${method} needs {"project", "runId": <id of a run>}, got ${JSON.stringify(input)}. Send the run chosen on the Runs page.`,
    );
  return { project, runId };
}

export function parseRunActionsRequest(input: unknown): RunInProject {
  return parseRunInProject(input, runsRequests.runsActions);
}

export function parseRunPointsRequest(input: unknown): RunInProject {
  return parseRunInProject(input, runsRequests.runsPoints);
}

/** Parses the input of `runs.now`; throws with the input it got for anything else. */
export function parseRunNowRequest(input: unknown): RunInProject {
  return parseRunInProject(input, runsRequests.runsNow);
}

/** Parses the input of `runs.merge`; throws with the input it got for anything else. */
export function parseRunMergeRequest(input: unknown): RunInProject {
  return parseRunInProject(input, runsRequests.runsMerge);
}

/** Parses the input of `runs.start`; throws with the input it got for anything else. */
export function parseRunsStartRequest(input: unknown): RunsStartRequest {
  const {
    project,
    items,
    pipeline,
    worktree,
    parallel,
    max,
    only,
    setups,
    coordinator,
  } = fieldsOf(input);
  if (
    !isIds(items) ||
    !isId(pipeline) ||
    typeof worktree !== "boolean" ||
    typeof parallel !== "boolean" ||
    (max !== null && typeof max !== "number") ||
    !isIdsByStep(only) ||
    !isSetupsByStep(setups) ||
    (coordinator !== null && !isSetup(coordinator))
  )
    throw new Error(
      `runs.start needs {"project", "items": [<id>], "pipeline": <name>, "worktree": <boolean>, "parallel": <boolean>, "max": <number> | null, "only": {<step>: [<id>]}, "setups": {<step>: {"agent", "model", "effort"}}, "coordinator": {"agent", "model", "effort"} | null, each setup value a text or null}, got ${JSON.stringify(input)}. Send the selection of the page.`,
    );
  const kept = Object.fromEntries(
    Object.entries(setups).map(([step, setup]) => [step, setupOf(setup)]),
  );
  return {
    project,
    confirmation: skillConfirmation(input),
    items,
    pipeline,
    worktree,
    parallel,
    max,
    only,
    setups: kept,
    coordinator: coordinator === null ? null : setupOf(coordinator),
  };
}

/** Parses the input of `runs.check`; throws with the input it got for anything else. */
export function parseRunsCheckRequest(input: unknown): RunsCheckRequest {
  const { project, items, pipeline } = fieldsOf(input);
  if (!isIds(items) || !isId(pipeline))
    throw new Error(
      `runs.check needs {"project", "items": [<id>], "pipeline": <name>}, got ${JSON.stringify(input)}. Send the selection of the page.`,
    );
  return { project, items, pipeline };
}

/** Parses the input of `runs.preview`; throws with the input it got for anything else. */
export function parseRunsPreviewRequest(input: unknown): RunsPreviewRequest {
  const { project, items, worktree, parallel, max } = fieldsOf(input);
  if (
    !isIds(items) ||
    typeof worktree !== "boolean" ||
    typeof parallel !== "boolean" ||
    (max !== null && typeof max !== "number")
  )
    throw new Error(
      `runs.preview needs {"project", "items": [<id>], "worktree": <boolean>, "parallel": <boolean>, "max": <number> | null}, got ${JSON.stringify(input)}. Send the selection of the page.`,
    );
  return { project, items, worktree, parallel, max };
}

/** Parses the input of `runs.read`; throws with the input it got for anything else. */
export function parseRunsReadRequest(input: unknown): RunsReadRequest {
  const { project, id } = fieldsOf(input);
  if (!isId(id))
    throw new Error(
      `runs.read needs {"project", "id": <id of an entry>}, got ${JSON.stringify(input)}. Send the id of the offered entry.`,
    );
  return { project, id };
}
