import type { StageNumber } from "../../cross-cutting/stage.model/index.ts";

export type StageStatus = {
  number: StageNumber;
  reached: boolean;
  /** The skill the project's mapping names for the stage. */
  effectiveSkill: { name: string; source: "map" };
};

export type StageFinding = {
  severity: "error";
  id: string;
  file: string;
} & (
  | { rule: "invalid-stages"; value: string }
  | {
      /** A selected stage the skill mapping names no skill for. */
      rule: "stage-without-skill";
      stage: StageNumber;
      /** The key of the skill mapping the stage takes, such as `stage-2`. */
      purpose: `stage-${StageNumber}`;
    }
);

export interface Stages {
  /** The selected stages, in the order of the project settings. */
  status(): Promise<StageStatus[]>;
  /** The first open stage, if the project still has one. */
  next(): Promise<StageStatus | undefined>;
  /** An invalid stage selection, or each selected stage without a skill. */
  check(): Promise<StageFinding[]>;
}

export class StagesError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StagesError";
  }
}
