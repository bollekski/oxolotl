import {
  projectStages,
  type StageNumber,
} from "../../cross-cutting/stage.model/index.ts";
import type { CoachStatus } from "../../logic/evolution.contract/index.ts";
import type { ScaleStatus } from "../../logic/scale.contract/index.ts";
import type { StageStatus } from "../../logic/stages.contract/index.ts";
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

export const projectSettingsRequests = {
  saveWorktree: "runs.saveWorktree",
  agents: "agents.settings",
  saveAgents: "agents.save",
  evolution: "project.evolution",
  coach: "coach.launch",
  read: "project.settings",
  launch: "operator.launch",
} as const;

type ProjectGate = { source: string } & (
  | { kind: "verify"; label: string; command: string }
  | { kind: "merge"; pipeline: string; mode: "auto" | "human" }
);

export type ProjectSettingsView = Pick<ScaleStatus, "size" | "risk"> & {
  worktree: boolean;
  initialized: boolean;
  backend: string;
  stages: StageStatus[];
  gates: ProjectGate[];
  skills: Readonly<Record<string, string>>;
};

type SettingsFailure =
  | { kind: "error"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

export type EvolutionAnswer =
  | ({ kind: "evolution" } & CoachStatus)
  | SettingsFailure;
export type CoachLaunch =
  | { kind: "launched"; terminal: string }
  | { kind: "setting"; fault: SettingFault }
  | SettingsFailure;

export type ProjectSettingsAnswer =
  | { kind: "settings"; settings: ProjectSettingsView }
  | SettingsFailure;

/** What the operator starts with: a skill, a task of the skill `operator`, or a stage. */
export type OperatorTarget =
  | "setup"
  | "operator"
  | "direct-change"
  | "new-pipeline"
  | StageNumber;
export type OperatorRequest = ProjectRequest & {
  target: OperatorTarget;
  confirmation?: SkillConfirmation;
};
export type OperatorLaunch =
  | SkillDecision
  | { kind: "launched"; terminal: string }
  | { kind: "setting"; fault: SettingFault }
  | { kind: "stage-unavailable"; stage: StageNumber }
  | { kind: "type-yourself"; command: string }
  | SettingsFailure;

export function parseOperatorRequest(input: unknown): OperatorRequest {
  const { project } = parseProjectRequest(input);
  const { target } = input as { target?: unknown };
  if (
    target === "setup" ||
    target === "operator" ||
    target === "direct-change" ||
    target === "new-pipeline"
  )
    return { project, target, confirmation: skillConfirmation(input) };
  const stage = projectStages.find((stage) => stage === target);
  if (stage !== undefined)
    return { project, target: stage, confirmation: skillConfirmation(input) };
  throw new Error(
    "operator.launch: send setup, operator, direct-change, new-pipeline or the number of an open stage as target.",
  );
}

export const roleKeys = {
  operator: {
    agent: "operatorAgent",
    model: "operatorModel",
    effort: "operatorEffort",
  },
  companion: {
    agent: "companionAgent",
    model: "companionModel",
    effort: "companionEffort",
  },
  coach: { agent: "coachAgent", model: "coachModel", effort: "coachEffort" },
} as const;
export type AgentPreferences = {
  values: Record<string, string>;
  agents: string[];
  settingsFile: string | null;
};
export function parseAgentChanges(input: unknown): Record<string, string> {
  if (
    !input ||
    typeof input !== "object" ||
    !("changes" in input) ||
    !input.changes ||
    typeof input.changes !== "object" ||
    Array.isArray(input.changes)
  )
    throw new Error(
      "agents.save needs a changes object. Send the changed agent settings.",
    );
  const keys = new Set<string>(
    Object.values(roleKeys).flatMap((row) => Object.values(row)),
  );
  const changes: Record<string, string> = {};
  for (const [key, value] of Object.entries(input.changes)) {
    if (!keys.has(key) || typeof value !== "string")
      throw new Error(
        `agents.save: invalid setting ${key}. Send only agent, model and effort as text.`,
      );
    changes[key] = value.trim();
  }
  return changes;
}
