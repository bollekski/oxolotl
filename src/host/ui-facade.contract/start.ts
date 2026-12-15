// What the dialog "Start" and the editor's worker say: the pipelines to pick from, the defaults
// and templates of a single session, starting a single session, and the single sessions the
// worker started. A run over the item starts with `runs.start`.
import type {
  StepKind,
  StepPrompt,
} from "../../logic/pipeline.contract/index.ts";
import type { AgentOffers } from "./pipelines.ts";
import {
  type ProjectRequest,
  parseProjectRequest,
  type WorkspaceProblem,
} from "./project.ts";
import type { SettingFault } from "./requirements.ts";
import {
  type SkillConfirmation,
  type SkillDecision,
  skillConfirmation,
} from "./skills.ts";

export const startRequests = {
  startPipelines: "start.pipelines",
  startSettings: "start.settings",
  startTalk: "start.talk",
  sessionLaunch: "session.launch",
  sessionsList: "sessions.list",
} as const;

/** Posted by the worker: a single session started or its terminal was closed; ask `sessions.list`. */
export const sessionsChanged = "sessions.changed";

/** Who the coordinator or a step of a pipeline runs as; null model or effort leaves it to the agent. */
export type AgentPick = {
  /** The step's agent, else the runner's default agent. */
  agent: string;
  model: string | null;
  effort: string | null;
};

export type StepLine = { id: string; kind: StepKind } & AgentPick;

export type PipelineLine = {
  name: string;
  /**
   * Who coordinates it, its steps in dep order and its fix step, null without fix rounds; null for a pipeline that cannot
   * be used, which `runs.check` explains.
   */
  usable: {
    coordinator: AgentPick;
    steps: StepLine[];
    fix: StepLine | null;
  } | null;
};

/** `start.pipelines`: every pipeline of the project and the installed agents with their offers, each with its own failure. */
export type StartPipelines =
  | { kind: "pipelines"; pipelines: PipelineLine[]; agents: AgentOffers }
  | { kind: "error"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** `start.settings` and `start.talk`: the item a single session would work on. */
type StartSettingsRequest = ProjectRequest & { item: string };

/** Why an item starts as a talk with the user: a disposition that waits for them, or a container without stories. */
export type TalkReason =
  | "ready-for-human"
  | "needs-info"
  | "needs-triage"
  | "raw";

/** Each agent's default model and effort of the plugin settings, empty where none is set. */
export type AgentDefault = { model: string; effort: string };

export type SessionDefaults =
  | {
      kind: "defaults";
      /** The setting `agent`, else the runner's default agent. */
      agent: string;
      byAgent: Record<string, AgentDefault>;
      /** The setting `promptSession` with the item filled in; null while it is empty. */
      prompt: string | null;
      /** The prompt setting of each talk with the item filled in; null while it is empty. */
      talkPrompts: Record<TalkReason, string | null>;
    }
  | { kind: "setting"; fault: SettingFault };

/** `start.talk`: choices for a conversation, independent of the project's pipelines. */
export type StartTalk =
  | { kind: "talk"; agents: AgentOffers; defaults: SessionDefaults }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

export type StepPrompts =
  | { kind: "prompts"; prompts: StepPrompt[] }
  | { kind: "error"; cause: string };

/** `start.settings`: the defaults of a single session and the briefs it can start from. */
export type StartSettings =
  | { kind: "settings"; defaults: SessionDefaults; steps: StepPrompts }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** `session.launch`: one agent session on the item. */
export type SessionLaunchRequest = ProjectRequest & {
  confirmation?: SkillConfirmation;
  item: string;
  agent: string;
  /** null leaves it to the agent; an effort needs a model. */
  model: string | null;
  effort: string | null;
  prompt: string;
  /** Whether the session works in a new worktree; without it, in the project's workspace. */
  worktree: boolean;
};

export type SessionLaunch =
  | SkillDecision
  | { kind: "launched"; terminal: string }
  | { kind: "refused"; cause: string }
  | { kind: "runner-failed"; code: string; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** A single session the worker started, as `sessions.list` answers it. */
export type SingleSession = {
  terminal: string;
  /** The id of the item it started at. */
  item: string;
  agent: string;
  model: string | null;
  effort: string | null;
  /** When the worker started it, ISO 8601. */
  started: string;
};

/** `sessions.list`: the single sessions of the project whose terminal the host still lists, oldest first. */
export type SessionsList =
  | { kind: "sessions"; sessions: SingleSession[] }
  | { kind: "error"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

const startModes = ["pipeline", "single"] as const;
export type StartMode = (typeof startModes)[number];

/**
 * The last choice of the dialog "Start" in a project. `agent` is null while no agent was offered;
 * `template` names the chosen template, null without one.
 */
export type StartChoice = {
  pipeline: string;
  worktree: boolean;
  agent: string | null;
  model: string;
  effort: string;
  template: string | null;
};

const isText = (value: unknown): value is string =>
  typeof value === "string" && value !== "";

const isTextOrNull = (value: unknown): value is string | null =>
  value === null || isText(value);

/** The choice in `value`; null for anything else. */
export function startChoiceOf(value: unknown): StartChoice | null {
  if (typeof value !== "object" || value === null) return null;
  const fields = value as Record<string, unknown>;
  const { pipeline, worktree, agent, model, effort, template } = fields;
  if (
    typeof pipeline !== "string" ||
    typeof worktree !== "boolean" ||
    !isTextOrNull(agent) ||
    typeof model !== "string" ||
    typeof effort !== "string" ||
    !isTextOrNull(template)
  )
    return null;
  return {
    pipeline,
    worktree,
    agent,
    model,
    effort,
    template,
  };
}

/** The fields of a request's input; throws like parseProjectRequest for a missing project. */
function fieldsOf(input: unknown): ProjectRequest & Record<string, unknown> {
  const { project } = parseProjectRequest(input);
  return { ...(input as Record<string, unknown>), project };
}

/** Parses the input of `start.settings`; throws with the input it got for anything else. */
export function parseStartSettingsRequest(
  input: unknown,
): StartSettingsRequest {
  const { project, item } = fieldsOf(input);
  if (!isText(item))
    throw new Error(
      `start.settings or start.talk needs {"project", "item": <id of an entry>}, got ${JSON.stringify(input)}. Send the id the dialog opened for.`,
    );
  return { project, item };
}

/** Parses the input of `session.launch`; throws with the input it got for anything else. */
export function parseSessionLaunchRequest(
  input: unknown,
): SessionLaunchRequest {
  const { project, item, agent, model, effort, prompt, worktree } =
    fieldsOf(input);
  if (
    !isText(item) ||
    !isText(agent) ||
    !isTextOrNull(model) ||
    !isTextOrNull(effort) ||
    (effort !== null && model === null) ||
    !isText(prompt) ||
    prompt.trim() === "" ||
    typeof worktree !== "boolean"
  )
    throw new Error(
      `session.launch needs {"project", "item": <id>, "agent": <name>, "model": <text> | null, "effort": <text with a model> | null, "prompt": <text>, "worktree": <boolean>}, got ${JSON.stringify(input)}. Send the choice of the dialog.`,
    );
  return {
    project,
    item,
    agent,
    model,
    effort,
    prompt,
    worktree,
    confirmation: skillConfirmation(input),
  };
}
