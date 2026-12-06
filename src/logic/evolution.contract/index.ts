// Evolution (docs/evolution.md): the setting that decides whether and when a coach session starts,
// and the candidate gate ("Rights"): the coach writes into its own folder, and the gate holds what
// it wrote to one change of one existing step.

/**
 * When a project evolves, the setting `evolution` ("Trigger and autonomy"): never, when the user
 * starts the coach, after each merged run, or once a finding recurs in `items` finished items.
 */
export type EvolutionTrigger =
  | { kind: "off" }
  | { kind: "on-demand" }
  | { kind: "after-run" }
  | { kind: "threshold"; items: number };

/** What a merge did about the coach: started a session, or why it started none. */
export type CoachStart =
  | {
      outcome: "started";
      /** The runner's handle of the session's terminal. */
      terminal: string;
    }
  | {
      /** The setting starts no session on this merge. */
      outcome: "not-due";
      trigger: EvolutionTrigger["kind"];
    }
  | {
      /** A candidate or proposal waits for the user's answer. */
      outcome: "answer-pending";
      /** The waiting file, relative to the project root. */
      file: string;
    }
  | {
      /** The setting, the coach's brief or the runner stopped the start; the merge stands. */
      outcome: "refused";
      reason: string;
    };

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
      rule: "unknown-evolution";
      /** The value of `evolution`, quoted as the settings file writes it. */
      value: string;
    }
  | {
      rule: "evolution-threshold-without-number";
      /** The value of `evolution`, quoted as the settings file writes it. */
      value: string;
    }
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
   * Every finding of the setting `evolution` and of the evolution folder: the setting, the number
   * of candidates, then per candidate its step, kind and changes, then the proposal, then each
   * invalid history line.
   */
  check(): Promise<EvolutionFinding[]>;
  /**
   * Starts a coach session for the user in the project's folder. Throws EvolutionError with the
   * setting `off` or an invalid one, while a candidate or proposal waits for the user's answer,
   * and without the coach's brief; a RunnerError of the start passes on.
   */
  startCoach(): Promise<{ terminal: string }>;
  /**
   * After the merge of a run: starts a coach session in the project's folder when the setting
   * asks for one, never while a candidate or proposal waits for the user's answer. Never throws for
   * an invalid setting, a missing brief or a refusing runner: the merge stands, the outcome says why.
   */
  afterMerge(): Promise<CoachStart>;
}

/** Evolution refused to start the coach and names the reason and the next step. */
export class EvolutionError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "EvolutionError";
  }
}
