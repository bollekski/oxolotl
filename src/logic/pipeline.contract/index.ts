import {
  type AgentSetup,
  type CoordinatorPurpose,
  coordinatorPurposes,
  type MergeGate,
  type RunPurpose,
  type StepKind,
} from "../../data/project-settings.contract/index.ts";
import type {
  BranchMerge,
  HookAction,
  RunPoint,
} from "../../data/run-checkouts.contract/index.ts";
import type { SavedRunReport } from "../../data/run-reports.contract/index.ts";
import type { CoachStart } from "../evolution.contract/index.ts";

// The pipeline a run follows (docs/components.md, "Project settings"; ADR-0012).

export type {
  AgentSetup,
  CoordinatorPurpose,
  HookAction,
  MergeGate,
  RunPurpose,
  StepKind,
};
export { coordinatorPurposes };

/** The pipeline a run follows unless it names another; init writes its file. */
export const defaultPipelineName = "default";

/**
 * A step a pipeline can list: a step file. The brief template says what the step does; the setup
 * says who does it.
 */
export type StepDefinition = AgentSetup & {
  id: string;
  /** The step file, relative to the project root. */
  file: string;
  kind: StepKind;
  /** The purpose whose mapped skill the step starts; null for the choice by kind. */
  purpose: RunPurpose | null;
  brief: string;
};

/** A step of a pipeline: its definition, and the ids of the steps it waits for. */
export type Step = Omit<StepDefinition, "kind"> & {
  kind: Exclude<StepKind, "fix">;
  deps: string[];
};

/** The step of the fix rounds after `unmet`, at most `rounds` of them. */
export type Fix = Omit<StepDefinition, "kind"> & { rounds: number };

/**
 * A pipeline: who coordinates it, the steps a run starts with, and the fix rounds after `unmet`;
 * `fix` is null for a pipeline without fix rounds.
 */
export type Pipeline = {
  name: string;
  /** The file it comes from, relative to the project root. */
  file: string;
  coordinator: AgentSetup;
  steps: Step[];
  fix: Fix | null;
  /** Who merges a run's branch once every item is verified. */
  merge: MergeGate;
};

/** The steps of the pipeline, then its fix step if it has one. */
export function everyStep(pipeline: Pipeline): (Step | Fix)[] {
  return pipeline.fix === null
    ? pipeline.steps
    : [...pipeline.steps, pipeline.fix];
}

/**
 * The purposes whose mapped skill the step starts: the purpose it names, else the one of its kind,
 * which for a build step is the purpose of the item, story or bug.
 */
export function purposesStartedBy(
  step: Pick<StepDefinition, "kind" | "purpose">,
): RunPurpose[] {
  if (step.purpose !== null) return [step.purpose];
  switch (step.kind) {
    case "build":
      return ["story", "bug"];
    case "verify":
      return ["verify"];
    case "fix":
      return ["fix"];
  }
}

/** What a finding of each rule names. */
export type PipelineFindingSubject =
  | {
      rule: "unknown-step";
      /** The id the pipeline lists, or names as its fix step, that no step file has. */
      step: string;
      /** The step file the id names, relative to the project root. */
      stepFile: string;
    }
  | {
      rule: "wrong-kind";
      step: string;
      kind: StepKind;
      /** Where the pipeline names it: `steps` takes build and verify steps, `fix` a fix step. */
      place: "steps" | "fix";
    }
  | { rule: "unknown-dep"; step: string; dep: string }
  | {
      rule: "duplicate-step";
      /** The id that the pipeline lists more than once. */
      step: string;
    }
  | {
      rule: "round-step-id";
      /** The step whose id is `fix` or ends in `-<number>`, like the tasks of a fix round. */
      step: string;
    }
  | {
      rule: "dep-cycle";
      /** The steps that wait for each other in a cycle, or for a step in one, in the order of the file. */
      steps: string[];
    }
  | {
      /** The project has no pipeline file at all; the finding names the one init writes. */
      rule: "missing-pipeline";
    };

/** A defect of one pipeline file; each one makes the pipeline unusable. */
export type PipelineFinding = {
  severity: "error";
  pipeline: string;
  /** The pipeline file, relative to the project root. */
  file: string;
} & PipelineFindingSubject;

export type PipelineFindingRule = PipelineFinding["rule"];

export interface Pipelines {
  /**
   * The pipeline of this name, from its file. Throws MissingPipelinesError when the project has no
   * pipeline file, PipelineError for a name without a file and for a pipeline with a finding.
   */
  pipeline(name: string): Promise<Pipeline>;
  /**
   * The names a run can be asked to follow: those of the pipeline files, sorted. A named pipeline
   * may still hold a finding. Throws MissingPipelinesError when the project has no pipeline file.
   */
  names(): Promise<string[]>;
  /**
   * Every finding of every pipeline file, ordered by pipeline, then in the order of the rules;
   * `missing-pipeline` alone for a project without any pipeline file.
   */
  check(): Promise<PipelineFinding[]>;
  /**
   * Gives the coordinator of the pipeline and its steps, the fix step included, new agents,
   * models and efforts, and writes every file whose setup changed: the pipeline file for the
   * coordinator, a step file per step. Resolves the files written, relative to the project root.
   * Throws PipelineError for an unknown or unusable pipeline and for steps that are not exactly
   * the pipeline's.
   */
  saveSetups(name: string, setups: PipelineSetups): Promise<string[]>;
  /**
   * Writes the starter pipeline `defaultPipelineName` and the steps it names, each only where the
   * project has no file of its name, so init never overwrites the user's own. Resolves the files
   * written, relative to the project root.
   */
  writeStarter(): Promise<string[]>;
}

/** The setups `saveSetups` writes: the coordinator's, and each step's by its id. */
export type PipelineSetups = {
  coordinator: AgentSetup;
  steps: Record<string, AgentSetup>;
};

/**
 * Agent, model and effort of a step or the coordinator for one run, in place of its own; a null
 * agent runs the runner's default agent, a null model or effort leaves it to the agent.
 */
export type SetupOverride = AgentSetup;

/** What `start` is asked to run. */
export type RunRequest = {
  /** Ids of stories, bugs, todos and debts, in the order the run works them. */
  items: string[];
  pipeline: string;
  /** Whether the run works in a new worktree; without it, in the project's checkout. */
  worktree: boolean;
  /**
   * Whether each group of items that no `blocked_by` connects gets a run of its own, so they run
   * in parallel; needs `worktree`. Without it, one run works every item.
   */
  parallel: boolean;
  /** The most items the run takes, the first ones of `items`, from 1; null takes all of them. */
  max: number | null;
  /**
   * Per step, the ids of the items that get it; a step it does not name runs for every item, and
   * a name the pipeline lacks is ignored. An item gets at least one step.
   */
  only: Record<string, string[]>;
  /**
   * Per step, the fix step included, the agent, model and effort its tasks run with in this run
   * instead of the step's own; a step it does not name keeps its own.
   */
  setups: Record<string, SetupOverride>;
  /** Who coordinates this run instead of the pipeline's coordinator; null keeps the pipeline's. */
  coordinator: SetupOverride | null;
};

/** A task of a run as it was created. */
export type StartedTask = {
  step: string;
  taskId: string;
  title: string;
  /** The id of the item the task works on. */
  story: string;
};

/** A run as `start` created it. */
export type StartedRun = {
  /** The id of the run's first item. */
  story: string;
  /** The ids of the items the run took, in the order it works them; todos and debts too. */
  stories: string[];
  /** The name of the pipeline the run follows. */
  pipeline: string;
  runId: string;
  /** Where the run works: its worktree, or the project's checkout without one. */
  worktree: { path: string; branch: string };
  /** One task per item and step, item by item, each dep first. */
  tasks: StartedTask[];
  /** The coordinator that works the run's tasks, by the runner's id of its session. */
  coordinator: { handle: string };
};

/** A run as `start` would make it: its items in order, and the branch it works on. */
export type PlannedRun = {
  items: string[];
  place:
    | { kind: "worktree"; branch: string }
    /** The project's checkout, on its current branch. */
    | { kind: "checkout"; branch: string };
};

/** A merge of a run's branch into the branch the run started from. */
export type MergedRun = {
  runId: string;
  /** The run's branch. */
  branch: string;
  /** The branch the run started from. */
  base: string;
} & (
  | (Extract<BranchMerge, { outcome: "merged" }> & {
      /** What the merge did about the coach (docs/evolution.md, "Trigger and autonomy"). */
      coach: CoachStart;
    })
  | Extract<BranchMerge, { outcome: "conflict" }>
);

/** The merge skill the coordinator starts on a run's branch, and the branch it merges into. */
export type MergeSkillStart = {
  invocation: string;
  branch: string;
  base: string;
};

/** What `advance` found after a verify, and the fix round it added if any. */
export type AdvancedRun = { story: string } & (
  | {
      /** The item is verified; the run is finished with it. */
      outcome: "done";
      /** What the automatic merge did about the coach; null when this advance merged nothing. */
      coach: CoachStart | null;
      /**
       * The merge skill the coordinator starts instead of an automatic merge, in its agent's syntax,
       * with the run's branch and the branch it merges into; null when advance names none.
       */
      mergeSkill: MergeSkillStart | null;
    }
  | {
      /** The item is unmet; a fix task and its subsequent checks were added. */
      outcome: "fix_round";
      /** The number of the round added, from 1. */
      round: number;
      /** The pipeline's limit of fix rounds. */
      limit: number;
      /** The fix task followed by all verify steps in dependency order. */
      tasks: StartedTask[];
    }
  | {
      /**
       * Tasks of the item have not completed, such as a verify step after the one that called;
       * nothing was decided or added. Call advance again once they completed.
       */
      outcome: "tasks_open";
      /** The titles of the item's tasks that are still open, in the order of the run. */
      openTasks: string[];
    }
  | {
      /** A task of the latest round has not completed; nothing was added. */
      outcome: "round_open";
      round: number;
    }
  | {
      /**
       * The item is unmet, and the latest fix round changed no file beside the item's record and
       * its run report; nothing was added, since another round would not change more. The user
       * decides on the open criteria.
       */
      outcome: "no_progress";
      /** The fix round that changed nothing. */
      round: number;
      /** The criteria not ticked, in the order of the item; empty when only findings are left. */
      openCriteria: string[];
    }
  | {
      /** The item is unmet and the fix rounds are used up; nothing was added. */
      outcome: "limit_reached";
      limit: number;
      /** The criteria not ticked, in the order of the item; empty when only findings are left. */
      openCriteria: string[];
    }
);

/** An item deferred in its run, with its saved end report. */
export type DeferredRun = {
  story: string;
  runId: string;
  /** The item's latest fix round, or 0 before its first round. */
  rounds: number;
  /** The end report: its file, relative to the project root, and the commit that holds it. */
  report: SavedRunReport;
};

/** An item ended by the coordinator outside the successful verify path. */
export type RunFinishReason = "tasks_completed" | "stopped";

/** A run whose workers `atWork` looks for, for one of its items: the item, the runner's run id and the run's pipeline. */
export type KnownRun = { story: string; runId: string; pipeline: string };

/** A task a worker holds now, as the runner names it: its title and the runner's id of the worker's session. */
export type HeldTask = { title: string; worker: string };

/** A task of a story's run that a worker holds now, with its step and that step's agent. */
export type TaskAtWork = {
  story: string;
  runId: string;
  /** The id of the step the task's title names; the fix step for a task of a fix round. */
  step: string;
  /** The step's agent, or the runner's default agent when the step names none. */
  agent: string;
  /** The runner's id of the worker's session. */
  worker: string;
};

export type { RunPoint };
export interface Runs {
  recordPoint(input: Omit<RunPoint, "run" | "step">): Promise<RunPoint>;
  pointsOf(run: string): Promise<RunPoint[]>;
  /**
   * Starts runs of the items along the pipeline (docs/domain-model.md, "Runs"): with `parallel`,
   * one run per group of items that no `blocked_by` connects, in the order of each group's first
   * item; without it, a single run of all items. Each run gets a worktree on a branch of its own
   * that starts from the current branch, or the project's checkout;
   * per item one task per step it gets, with a brief and any required two-axis review task;
   * `review: required` written into each item that gets a verify step, where the run works,
   * and committed there; then the pipeline's coordinator. Items beyond `max` are neither checked
   * nor touched.
   *
   * An item that gets a build step is a story or bug of the frontier, one blocked only by items
   * listed before it included, an open todo or an open or accepted debt; an item that gets no
   * build step has delivery `built`. Throws PipelineError, naming why and changing nothing, for
   * any other item, for an item without a step, for no or a repeated id, for a `max` below 1,
   * for `parallel` without a worktree, for an unknown or invalid pipeline, for a setup of a step the pipeline lacks, for a checkout
   * without a branch, and without a worktree while a run works in the checkout. Work's and the
   * runner's errors pass through; runs started before such an error keep running.
   */
  start(
    request: RunRequest,
    prepareWorktree?: (path: string) => Promise<void>,
  ): Promise<StartedRun[]>;
  /**
   * The runs `start` would make of these items now, in its order, without checking whether the
   * items may run; none for no item. Changes nothing. Throws PipelineError for `parallel` without
   * a worktree, a `max` below 1 and a checkout without a branch.
   */
  preview(
    request: Pick<RunRequest, "items" | "worktree" | "parallel" | "max">,
  ): Promise<PlannedRun[]>;
  /**
   * Merges the run's branch into the branch the run started from. A conflict changes nothing and
   * names the files. Throws PipelineError, naming why and the next step, for a run this clone
   * holds no record of, one without a worktree, one that still works, and when the repository refuses; the
   * runner's errors pass through.
   */
  merge(runId: string): Promise<MergedRun>;
  /**
   * The one decision after a verify (ADR-0012): reads the item's delivery and, when it is unmet,
   * after a verdict `changes` or with an open criterion, below the pipeline's limit of fix rounds,
   * adds a fix task followed by the required checks to the item's run, sent from the agent session
   * that calls it, the run's coordinator. On the coordinator's last successful advance from the run branch it
   * merges when the effective merge gate is automatic and every item's checks passed; with a
   * mapped merge skill it leaves the branch unmerged and names that skill instead.
   * Counts the rounds from the run's task titles; adds nothing while the latest
   * round still has open tasks. Throws PipelineError for an item without a verdict and
   * for one without a run.
   */
  advance(item: string, pipeline: string, runId?: string): Promise<AdvancedRun>;
  /**
   * Defers an item at any point in its run and records the end report in the current checkout.
   */
  defer(item: string, pipeline: string, runId?: string): Promise<DeferredRun>;
  /** Records completion without a verify task, or a stop at a user decision point. */
  finish(
    item: string,
    pipeline: string,
    runId: string,
    reason: RunFinishReason,
  ): Promise<DeferredRun>;
  /**
   * The held tasks that belong to the given runs, in the order of `held`, without asking the
   * runner: a task belongs to the last of `runs` whose item id (`story`) starts its title,
   * followed by a space. The role comes from the step the rest of the title names in that run's
   * pipeline. Throws PipelineError for an unknown pipeline of any run and for a task whose title
   * names no step of its run's pipeline.
   */
  atWork(runs: KnownRun[], held: HeldTask[]): Promise<TaskAtWork[]>;
}

/** The brief of a pipeline step for one item, which a single session can start from. */
export type StepPrompt = { pipeline: string; step: string; prompt: string };

/** A single agent session on one item, outside any run. */
export type SessionRequest = {
  /** The id of the story, bug, todo or debt the session works on. */
  item: string;
  /** The runner's name of the agent. */
  agent: string;
  /** null leaves it to the agent; an effort needs a model. */
  model: string | null;
  effort: string | null;
  /** The agent's first prompt. */
  prompt: string;
  /** Where the session works: a new worktree on a branch of its own, or an existing folder. */
  place: { kind: "worktree" } | { kind: "folder"; path: string };
};

/** A single session as it started: the runner's id of the session and where it works. */
export type StartedSession = { terminal: string; folder: string };

export interface Sessions {
  /**
   * The brief of every step of every usable pipeline for the item, rendered as a run renders it,
   * by pipeline name, then in the order of the pipeline's steps. A pipeline with a finding gives
   * none. Work's and the settings' errors pass through.
   */
  stepPrompts(item: string): Promise<StepPrompt[]>;
  /**
   * Starts the session. A new worktree starts from the current branch; throws PipelineError, naming
   * why and changing nothing, for a checkout without a branch and for an item file that differs
   * from the last commit. Work's and the runner's errors pass through.
   */
  start(
    request: SessionRequest,
    prepareWorktree?: (path: string) => Promise<void>,
  ): Promise<StartedSession>;
}

/** Base error of the pipeline logic: a pipeline that is unknown or invalid. */
export class PipelineError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "PipelineError";
  }
}

/** The project has no pipeline file at all: init was not run. */
export class MissingPipelinesError extends PipelineError {
  constructor(message: string) {
    super(message);
    this.name = "MissingPipelinesError";
  }
}
