// Where runs work (docs/domain-model.md, "Runs"): the checkout of the project, the commits
// oxolotl makes there, what it remembers about each run it started, and the merge of a run's
// branch. The records are local to the clone, never committed, and may be lost.
import type {
  HookInstruction,
  MergeGate,
  RunHook,
} from "../project-settings.contract/index.ts";

/** The checkout of the project: its folder and the branch it has checked out. */
export type Checkout = { path: string; branch: string };

/** What oxolotl remembers about a run it started. */
export type RunRecord = {
  runId: string;
  hooks?: HookPlan;
  /** The folder of the checkout the run was started from; without branches, it works there. */
  checkout: string;
  /** The runner's handle of the coordinator's terminal. */
  coordinator: string;
  /** The run's own branch and the branch it started from; null for a run without a worktree. */
  branches: { run: string; base: string } | null;
  /** Each task created while a canary ran on its step, with the version it got then. */
  canaryTasks: CanaryTask[];
  /** Planned build tasks and the commit before their item's first dispatch. Older runs lack these. */
  buildTasks?: { taskId: string; item: string; start: string | null }[];
  /** How the run was started, for the lists of runs. Older runs lack it. */
  start?: RunStart;
  /** Who the run's start set in place of the pipeline's own; a fix round's tasks follow it too. */
  setups: RunSetups;
};

export type RunStart = {
  /** The name of the runner that carries the run; another runner cannot read its state. */
  runner: string;
  /** The ids of the run's items, in the order it works them. */
  items: string[];
  pipeline: string;
  /** ISO 8601. */
  started: string;
};

/** Agent, model and effort of a role; null agent: the runner's default, null model or effort: the agent's. */
export type RoleSetup = {
  agent: string | null;
  model: string | null;
  effort: string | null;
};

/** The coordinator, null for the pipeline's own, and each step by id the run set in place of its own. */
export type RunSetups = {
  coordinator: RoleSetup | null;
  steps: Record<string, RoleSetup>;
};

/** A run that set no setup of its own, and every run a record from before setups were kept. */
export const NO_SETUPS: RunSetups = { coordinator: null, steps: {} };

/**
 * A task created while a canary ran on its step (docs/evolution.md, "Measuring a candidate"):
 * the version the task got when it was created, which the end report names.
 */
export type CanaryTask = {
  taskId: string;
  step: string;
  /** The day the canary started, YYYY-MM-DD: it tells one canary of the step from a later one. */
  since: string;
  version: "candidate" | "live";
};

/**
 * What a commit range did to one file: added it, changed it or removed it, with the lines it
 * removed and added; both null for a binary file.
 */
export type FileChange = {
  file: string;
  change: "added" | "changed" | "removed";
  removed: number | null;
  added: number | null;
};

export type BranchMerge =
  /** `commit` is the tip of the base branch after the merge. */
  | { outcome: "merged"; commit: string }
  /** Nothing changed; the files both branches changed in ways that cannot be joined. */
  | { outcome: "conflict"; files: string[] };

/** A worker's choice to confirm or an action it leaves to the user. */
export type RunPoint = {
  kind: "choice" | "action";
  text: string;
  reason: string;
  item: string;
  step: string;
  run: string;
};

export interface RunCheckouts {
  appendPoint(point: RunPoint): Promise<void>;
  pointsOf(run: string): Promise<RunPoint[]>;
  /** The checkout of the project. Throws RunCheckoutError when it has no branch checked out. */
  current(): Promise<Checkout>;
  /**
   * Those of the files of the project's checkout that differ from its last commit, untracked ones
   * too; paths relative to it.
   */
  uncommitted(files: string[]): Promise<string[]>;
  /**
   * Commits these files of the checkout in the folder alone, paths relative to it; other pending
   * changes stay as they were. Adds no commit when the files are unchanged.
   */
  commit(folder: string, files: string[], message: string): Promise<void>;
  /**
   * The text of the file at the commit, its path relative to the project folder; null when the
   * commit holds no such file. Throws RunCheckoutError for a commit the repository does not hold.
   */
  fileAt(commit: string, file: string): Promise<string | null>;
  /**
   * The files of the project folder that differ between the two commits, relative to it. Throws
   * RunCheckoutError for a commit the repository does not hold.
   */
  changedFiles(from: string, to: string): Promise<string[]>;
  /**
   * The changes between the two commits to the files of the project folder that match one of the
   * globs, paths relative to it, ordered by path; empty for no glob. A glob is relative to the
   * project folder; `**` spans folders, `*` stays within one. A renamed file counts as removed
   * and added. Throws RunCheckoutError for a commit the repository does not hold.
   */
  fileChanges(from: string, to: string, globs: string[]): Promise<FileChange[]>;
  /**
   * The newest commit in the history of the checkout's HEAD that changed the file, its path
   * relative to the project folder; null when none did.
   */
  lastCommitOf(file: string): Promise<string | null>;
  /**
   * Whether `commit` is `of` or in its history. Throws RunCheckoutError for a commit the
   * repository does not hold.
   */
  isAncestor(commit: string, of: string): Promise<boolean>;
  record(run: RunRecord): Promise<void>;
  /**
   * Adds tasks of a fix round to the record of the run. Throws RunCheckoutError when this clone
   * holds no record of the run.
   */
  recordCanaryTasks(runId: string, tasks: CanaryTask[]): Promise<void>;
  /** The record of the run; null when this clone holds none. */
  recordOf(runId: string): Promise<RunRecord | null>;
  /** The record of every run this clone remembers. */
  records(): Promise<RunRecord[]>;
  /**
   * Merges the branch `branch` into the branch `base`, in the checkout that has `base` checked out.
   * A conflict leaves `base` and its checkout as they were. Throws RunCheckoutError, changing
   * nothing, when no checkout has `base`, when a merge is already in progress there, and when the
   * repository refuses the merge, as over uncommitted changes it would overwrite.
   */
  merge(base: string, branch: string): Promise<BranchMerge>;
}

/** Base error of the run checkouts: the repository refused, or a record is incomplete. */
export class RunCheckoutError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "RunCheckoutError";
  }
}

export type HookPlan = {
  commands: RunHook[];
  folder: string;
  branch: string;
  base: string;
  merge: MergeGate;
  lastItem: string;
};

export type HookEvent = Pick<HookPlan, "branch" | "base" | "merge"> & {
  run: string;
  commit: string;
} & (
    | { event: "run.started" | "run.merged" }
    | { event: "step.started"; item: string; step: string }
    | {
        event: "step.ended";
        item: string;
        step: string;
        outcome: "completed" | "failed";
      }
    | { event: "feature.completed"; feature: string }
    | { event: "user.needed"; item: string; question: string }
    | {
        event: "item.ended" | "run.ended";
        item: string;
        outcome: "completed" | "stopped" | "deferred";
        report: string;
      }
  );

export type HookAction = { event: HookEvent; action: HookInstruction } & (
  | { status: "running" | "succeeded" | "wait_exceeded" }
  | { status: "failed"; exitCode: number | null; output: string }
  | { status: "aborted"; reason: string }
);

export interface RunHooks {
  /** Holds the first dispatch until run.started has registered its actions. */
  duringStart<T>(run: string, start: () => Promise<T>): Promise<T>;
  settings(): Promise<RunHook[]>;
  head(folder: string): Promise<string>;
  /** Tells the caller of a hook that could not be reported, without changing the run. */
  warn(message: string): void;
  start(folder: string, event: HookEvent, hooks: RunHook[]): Promise<void>;
}
