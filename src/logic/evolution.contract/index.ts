// The candidate gate of evolution (docs/evolution.md, "Rights"): the coach writes into its own
// folder, and the gate holds what it wrote to one change of one existing step.

/** The parts of a step a candidate can change. */
export type StepPart = "kind" | "agent" | "model" | "effort" | "brief";

type EvolutionFindingSubject =
  | {
      rule: "extra-candidate";
      /** Every candidate file, relative to the project root, ordered. */
      candidates: string[];
    }
  | {
      rule: "candidate-unknown-step";
      step: string;
      /** The live step file the candidate would replace, which is missing. */
      stepFile: string;
    }
  | { rule: "candidate-changes-kind"; step: string; from: string; to: string }
  | {
      rule: "candidate-several-changes";
      step: string;
      /** The changed parts, in the order of StepPart. */
      changes: StepPart[];
    }
  | { rule: "candidate-unchanged"; step: string }
  | { rule: "candidate-without-proposal" }
  | {
      rule: "invalid-history-line";
      /** 1-based. */
      line: number;
      text: string;
    };

export type EvolutionFinding = {
  severity: "error";
  /** The file the finding is about, relative to the project root. */
  id: string;
  /** The file to change, relative to the project root. */
  file: string;
} & EvolutionFindingSubject;

export interface Evolution {
  /**
   * Every finding of the evolution folder: the number of candidates, then per candidate its step,
   * kind and changes, then the proposal, then each invalid history line.
   */
  check(): Promise<EvolutionFinding[]>;
}
