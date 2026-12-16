// The settings a project keeps in its ProjectContext file and its pipeline files
// (docs/components.md, "Project settings").

/** One labelled gate command of the ProjectContext, such as `test: npm test`. */
export type VerifyCommand = { label: string; command: string };

export const skillPurposes = [
  "raw-epic",
  "raw-feature",
  "cut",
  "story",
  "bug",
  "verify",
  "review",
  "fix",
  "coordinate",
  "merge",
  "stage-1",
  "stage-2",
  "stage-3",
  "stage-4",
  "stage-5",
  "stage-6",
  "software-design",
] as const;
export type SkillPurpose = (typeof skillPurposes)[number];

/**
 * The purposes whose skill a step's agent starts without a user, from its brief: the model itself
 * calls the skill, which a skill closed to model invocation refuses.
 */
export const runPurposes = [
  "cut",
  "story",
  "bug",
  "verify",
  "review",
  "fix",
] as const satisfies readonly SkillPurpose[];
export type RunPurpose = (typeof runPurposes)[number];

/**
 * The purposes whose skill a run's coordinator starts without a user: `coordinate` from the start
 * of its brief, `merge` from the last successful advance.
 */
export const coordinatorPurposes = [
  "coordinate",
  "merge",
] as const satisfies readonly SkillPurpose[];
export type CoordinatorPurpose = (typeof coordinatorPurposes)[number];
export type SkillMap = Readonly<Partial<Record<SkillPurpose, string>>>;

export interface ProjectStageSettings {
  /** Stage selection and the settings a stage can require. */
  stageSettings(): Promise<
    Pick<ProjectContext, "principles" | "skills" | "verify"> & {
      file: string;
      stages: unknown;
      size: unknown;
      risk: unknown;
      stack: unknown;
      rules: unknown;
    }
  >;
}

/** The ProjectContext of the domain model, as far as oxolotl reads it. */
export type ProjectContext = {
  /**
   * The folder of the work store, relative to the project root, with `/` as separator and
   * without a trailing one, such as `reqs`, or the configured issue tracker.
   */
  work: string | { tracker: string; close?: "oxo" | "pr" };
  /** The language of the project's content, templates and briefs, such as `de`; null when unset. */
  language: string | null;
  /** The gates, in the order of the file. */
  verify: VerifyCommand[];
  /** The rules no gate can check, in the order of the file. */
  principles: string[];
  /** The skill per purpose; a purpose the mapping lacks has no skill. */
  skills: SkillMap;
  /**
   * The globs of the project's test files relative to the project root, such as `test/**`, in the
   * order of the file; null when unset. `**` spans folders, `*` stays within one.
   */
  tests: string[] | null;
};

/**
 * What a step does: build the item, verify what a build delivered, or fix what a verify found
 * (the step of a fix round).
 */
export type StepKind = "build" | "verify" | "fix";

/** Who works a task: the agent, its model and its effort; each null leaves it to the runner. */
export type AgentSetup = {
  agent: string | null;
  model: string | null;
  effort: string | null;
};

/** One step file: what the step does, as a brief template, and who does it. */
export type StepSettings = AgentSetup & {
  /** The file name without its extension. */
  id: string;
  /** The file, relative to the project root, with `/` as separator. */
  file: string;
  kind: StepKind;
  /**
   * The purpose whose mapped skill the step starts; null keeps the choice by kind (docs/domain-model.md,
   * ProjectContext).
   */
  purpose: RunPurpose | null;
  /** The brief template, with placeholders for the item, its refs, principles and verify. */
  brief: string;
};

/** A step as a pipeline file lists it: the id of a step, and the ids of the steps it waits for. */
export type PipelineStepSettings = { step: string; deps: string[] };

/**
 * The step of the fix rounds a run adds after a verify with delivery `unmet`, at most `rounds` times.
 * A pipeline without it has no fix rounds, such as one whose verify step fixes what it finds.
 */
export type FixSettings = { step: string; rounds: number };

/** Who brings a run's branch into the branch it started from: the run itself, or the user. */
export const mergeGates = ["auto", "human"] as const;
export type MergeGate = (typeof mergeGates)[number];

/** One pipeline as its file states it; whether it is valid decides the pipeline logic. */
export type PipelineSettings = {
  /** The file name without its extension. */
  name: string;
  /** The file, relative to the project root, with `/` as separator. */
  file: string;
  /** Who coordinates a run of the pipeline. */
  coordinator: AgentSetup;
  steps: PipelineStepSettings[];
  /** null without the key `fix`. */
  fix: FixSettings | null;
  merge: MergeGate;
};

/**
 * Size and risk as the ProjectContext file states them, unchecked: whether a value is valid
 * decides the logic that reads it. Each value is undefined without its key.
 */
export type ScaleSettings = {
  /** The ProjectContext file, relative to the project root, with `/` as separator. */
  file: string;
  size: unknown;
  risk: unknown;
};

export interface ProjectSettings {
  /** The ProjectContext of the project; the defaults when the project has no file. */
  context(): Promise<ProjectContext>;
  /** Every pipeline file of the project, ordered by name; empty when there is none. */
  pipelines(): Promise<PipelineSettings[]>;
  /** Every step file of the project, ordered by id; empty when there is none. */
  steps(): Promise<StepSettings[]>;
  /** Size and risk of the ProjectContext; each undefined when the project has no file. */
  scale(): Promise<ScaleSettings>;
  /**
   * Writes the pipeline to its file, which it creates or replaces; resolves the file, relative to
   * the project root. Throws ProjectSettingsError when the file cannot be written.
   */
  writePipeline(pipeline: Omit<PipelineSettings, "file">): Promise<string>;
  /**
   * Writes the step to its file, which it creates or replaces; resolves the file, relative to the
   * project root. Throws ProjectSettingsError when the file cannot be written.
   */
  writeStep(step: Omit<StepSettings, "file">): Promise<string>;
  /**
   * Writes the pipeline to its file only when that file does not exist, checked by the write
   * itself; resolves the file, relative to the project root, or null for an existing one. Throws
   * ProjectSettingsError when the file cannot be written.
   */
  createPipeline(
    pipeline: Omit<PipelineSettings, "file">,
  ): Promise<string | null>;
  /** Like createPipeline, for a step file. */
  createStep(step: Omit<StepSettings, "file">): Promise<string | null>;
}

/** A proposal of the coach, as its file states it. */
export type ProposalSettings = {
  /** The file, relative to the project root. */
  file: string;
  /** The file name without its extension; the step's id for the proposal behind a candidate. */
  name: string;
  /**
   * The lines of the frontmatter as written, unchecked: `key: value` between two `---` lines at the
   * top; empty without a frontmatter. Whether the values are valid decides the evolution logic.
   */
  frontmatter: Record<string, string>;
};

/** What the coach of evolution left in its folder, as the files state it. */
export type EvolutionSettings = {
  /** The candidate step files, ordered by id; each `file` lies in the candidate folder. */
  candidates: StepSettings[];
  /** The proposals, ordered by name. */
  proposals: ProposalSettings[];
  /** The history file, relative to the project root, and its lines; no lines without the file. */
  history: { file: string; lines: string[] };
  /** The rounds file of a level-3 series and its lines; no lines without the file. */
  rounds: { file: string; lines: string[] };
  /** The text of the coach's brief; null without the file. */
  coachBrief: string | null;
};

export interface ProjectEvolutionSettings {
  /**
   * The candidates, proposals and history of evolution. Throws ProjectSettingsError for a candidate
   * that is no valid step file.
   */
  evolution(): Promise<EvolutionSettings>;
  /**
   * The setting `evolution` of the ProjectContext file as written, unchecked: whether it is valid
   * decides the evolution logic. The value is undefined without the key.
   */
  evolutionSetting(): Promise<{ file: string; value: unknown }>;
  /**
   * The setting `autonomy` of the ProjectContext file as written, unchecked, like
   * evolutionSetting.
   */
  autonomySetting(): Promise<{ file: string; value: unknown }>;
}

export type InitializationSettings = {
  /** The tracker selected for the project, or undefined to keep the current setting. */
  tracker?: string;
  /** The selected stages, or undefined to keep the current setting. */
  stages?: readonly number[];
  /** Approved mappings to merge with the existing mappings. */
  skills?: SkillMap;
};

export interface ProjectInitialization {
  /** Reads the settings and prepares the write for after the project skills are installed. */
  prepareInitialization(
    settings: InitializationSettings,
  ): Promise<() => Promise<string[]>>;
}

/** Base error of the project settings: a file that cannot be read or holds an invalid value. */
export class ProjectSettingsError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "ProjectSettingsError";
  }
}

export const hookEvents = [
  "run.started",
  "item.ended",
  "run.ended",
  "step.started",
  "step.ended",
  "feature.completed",
  "run.merged",
  "user.needed",
] as const;
export type HookInstruction =
  | { command: string }
  | { agent: string; prompt: string; model?: string; effort?: string };

export type RunHook = { on: (typeof hookEvents)[number] } & HookInstruction &
  ({ wait?: false; timeout?: never } | { wait: true; timeout?: number });

export function hookInstruction(hook: RunHook): HookInstruction {
  const { on: _on, wait: _wait, timeout: _timeout, ...instruction } = hook;
  return instruction;
}

/** A leading /skill or $skill, including its plugin namespace when qualified. */
export function hookSkill(prompt: string): string | undefined {
  return /^[/$]([\w-]+(?::[\w-]+)?)(?=\s|$)/.exec(prompt)?.[1];
}

export const defaultHookTimeout = 600;
export const hookFormat = [
  `on: ${hookEvents.join(" | ")}`,
  "command: non-blank shell command, or agent and prompt with optional model and effort",
  "optional wait: boolean",
  "optional timeout: positive whole seconds, with wait: true",
];

export function runHooks(value: unknown, file: string): RunHook[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || !value.every(isRunHook))
    throw new ProjectSettingsError(
      `${file}: invalid hooks. Write an array of objects with ${hookFormat.join(", ")}.`,
    );
  return value;
}

function isRunHook(value: unknown): value is RunHook {
  if (typeof value !== "object" || value === null) return false;
  const hook = value as Record<string, unknown>;
  const { on, wait, timeout } = hook;
  return (
    hookEvents.some((event) => event === on) &&
    (wait === undefined || typeof wait === "boolean") &&
    (timeout === undefined ||
      (wait === true &&
        typeof timeout === "number" &&
        Number.isSafeInteger(timeout) &&
        timeout > 0)) &&
    hasInstruction(hook)
  );
}

function hasInstruction(hook: Record<string, unknown>) {
  const keys = Object.keys(hook).filter(
    (key) => !["on", "wait", "timeout"].includes(key),
  );
  if ("command" in hook) return keys.length === 1 && hookText(hook.command);
  return (
    keys.every((key) => ["agent", "prompt", "model", "effort"].includes(key)) &&
    hookText(hook.agent) &&
    hookText(hook.prompt) &&
    (hook.model === undefined || hookText(hook.model)) &&
    (hook.effort === undefined || hookText(hook.effort))
  );
}

function hookText(value: unknown) {
  return (
    typeof value === "string" && value.trim() !== "" && !value.includes("\0")
  );
}
