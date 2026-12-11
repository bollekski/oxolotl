import type { RunRequest } from "../../logic/pipeline.contract/index.ts";

export type SkillConfirmation = {
  plan: string;
  overwrite: string[];
  skip: boolean;
};

export type SkillDecision =
  | { kind: "skills-conflict"; path: string }
  | {
      kind: "skills-consent";
      action: "install" | "update" | "remove";
      plan: string;
      canSkip: boolean;
      files: SkillPath[];
    };

export type SkillPath = {
  path: string;
  kind: "added" | "changed" | "deleted";
  edited: boolean;
  worktree?: true;
};

export const skillRequests = {
  list: "skills.list",
  remove: "skills.remove",
} as const;

export type InstalledSkillsAnswer =
  | { kind: "skills"; paths: string[] }
  | { kind: "error"; cause: string };

export type RemoveSkillsAnswer =
  | { kind: "removed" }
  | SkillDecision
  | { kind: "error"; cause: string };

export function skillConfirmation(
  input: unknown,
): SkillConfirmation | undefined {
  if (
    typeof input !== "object" ||
    input === null ||
    !("skillConfirmation" in input)
  )
    return undefined;
  const value = input.skillConfirmation;
  if (
    typeof value !== "object" ||
    value === null ||
    !("plan" in value) ||
    typeof value.plan !== "string" ||
    !("skip" in value) ||
    typeof value.skip !== "boolean" ||
    !("overwrite" in value) ||
    !Array.isArray(value.overwrite) ||
    !value.overwrite.every((path) => typeof path === "string")
  )
    throw new Error("Send the skill confirmation from the displayed plan.");
  return { plan: value.plan, skip: value.skip, overwrite: value.overwrite };
}

export type SkillPreparation =
  | SkillDecision
  | { kind: "ready"; prepareWorktree?: (path: string) => Promise<void> };

export type SkillStart =
  | { kind: "operator"; agent: string; skill: string }
  | { kind: "session"; agent: string; prompt: string; worktree: boolean }
  | { kind: "run"; request: RunRequest };

export type SkillService = {
  prepare(
    project: string,
    start: SkillStart,
    choice?: SkillConfirmation,
  ): Promise<SkillPreparation>;
  list(project: string): Promise<InstalledSkillsAnswer>;
  remove(
    project: string,
    choice?: SkillConfirmation,
  ): Promise<RemoveSkillsAnswer>;
};
