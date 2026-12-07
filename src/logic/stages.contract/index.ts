import type { StageNumber } from "../../cross-cutting/stage.model/index.ts";

export type StageStatus = {
  number: StageNumber;
  reached: boolean;
  /** The skill the project's mapping names for the stage, else the bundled skill and its argument. */
  effectiveSkill: StageSkill;
};

/** A mapped skill starts as it is; the bundled stage skill starts with the stage number. */
export type StageSkill =
  | { name: string; source: "map" }
  | { name: string; source: "bundled"; stage: StageNumber };

export type StageFinding = {
  severity: "error";
  rule: "invalid-stages";
  id: string;
  file: string;
  value: string;
};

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
