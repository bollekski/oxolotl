// Evolution (docs/evolution.md): the setting that decides whether and when a coach session starts,
// and the candidate gate ("Rights"): the coach writes into its own folder, and the gate holds each
// candidate to one change of one existing step with a proposal beside it.

/**
 * When a project evolves, the setting `evolution` ("Trigger and autonomy"): never, when the user
 * starts the coach, after each merged run, or once a finding recurs in `items` finished items.
 */
export type EvolutionTrigger =
  | { kind: "off" }
  | { kind: "on-demand" }
  | { kind: "after-run" }
  | { kind: "threshold"; items: number };

/**
 * How far the coach may go without the user, the setting `autonomy` ("Trigger and autonomy"):
 * at level 2 it proposes and the user decides every proposal; at level 3 it promotes a candidate of
 * `agent`, `model` or `effort` that measures better on its canary without asking. Level 1, the
 * user changing the factory by hand, needs no coach and no setting.
 */
export type AutonomyLevel = 2 | 3;

/** The rounds of one level-3 series: after this many the coach stops and shows its summary. */
export const maxRounds = 10;

/** What a merge did about the coach: started a session, or why it started none. */
export type CoachStart =
  | {
      outcome: "started";
      /** The runner's id of the session. */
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
      /** The setting or the runner stopped the start; the merge stands. */
      outcome: "refused";
      reason: string;
    };

/** The parts of a step a candidate can change. */
export type StepPart = "kind" | "agent" | "model" | "effort" | "brief";

/** The part a candidate changes, with the candidate's value; the kind never changes. */
export type CandidateChange =
  | { agent: string | null }
  | { model: string | null }
  | { effort: string | null }
  | { brief: string };

/**
 * A canary that runs (docs/evolution.md, "Measuring a candidate"): the user answered canary on the
 * proposal named after the step, so one in `share` items of the step runs with the candidate and
 * the rest with the live step, in the same period.
 */
export type Canary = {
  /** The step of the candidate; never a verify step. */
  step: string;
  change: CandidateChange;
  /** One in `share` items runs the candidate; a whole number from 2. */
  share: number;
  /** The day the canary started, YYYY-MM-DD. */
  since: string;
};

/**
 * Whether the item runs the candidate of the canary. The item's id decides, so every round of an
 * item and every later run of it get the same version, and the end report can name it.
 */
export function runsCandidate(canary: Canary, item: string): boolean {
  return fnv1a(item) % canary.share === 0;
}

/** The 32-bit FNV-1a hash of the text's UTF-16 code units: stable across processes. */
function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
}

type EvolutionFindingSubject =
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
  | {
      rule: "candidate-without-proposal";
      /** The step of the candidate; the finding's file is the proposal named after it. */
      step: string;
    }
  | {
      rule: "canary-on-verify-step";
      /** The verify step of the candidate; the finding's file is its proposal. */
      step: string;
    }
  | {
      rule: "canary-without-candidate";
      /** The name of the proposal, which no candidate of a step shares. */
      proposal: string;
      /** The candidate step file the canary would run, which is missing. */
      candidateFile: string;
    }
  | {
      rule: "invalid-canary";
      /** The frontmatter key of the proposal. */
      key: "canary" | "share" | "items" | "bound";
      /** The value as written; null without the key. */
      value: string | null;
    }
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
      rule: "unknown-autonomy";
      /** The value of `autonomy`, quoted as the settings file writes it. */
      value: string;
    }
  | { rule: "rounds-without-target" }
  | {
      rule: "invalid-round-line";
      /** 1-based. */
      line: number;
      text: string;
    }
  | {
      rule: "too-many-rounds";
      rounds: number;
      limit: number;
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

export type CoachStatus = {
  trigger: EvolutionTrigger;
  autonomy: AutonomyLevel;
  waiting: string | null;
};

/** The agent, model and effort a coach starts with; null leaves model and effort to the agent. */
export type CoachPick = {
  agent: string;
  model: string | null;
  effort: string | null;
};

export interface Evolution {
  /** The current settings and the file awaiting an answer, without starting a session. */
  coachStatus(): Promise<CoachStatus>;
  /**
   * Every finding of the settings `evolution` and `autonomy` and of the evolution folder: the
   * settings, then per candidate its step, kind and changes, then per candidate its proposal, then
   * per proposal its canary, then each invalid history line, then the rounds of a level-3 series.
   */
  check(): Promise<EvolutionFinding[]>;
  /**
   * The canaries that run, ordered by step: each proposal whose frontmatter carries `canary`, but
   * none of a verify step, which never runs as canary. Throws EvolutionError for a canary that check
   * reports otherwise, so no run starts with a candidate the gate refuses.
   */
  canaries(): Promise<Canary[]>;
  /**
   * Starts a coach session for the user in the project's folder; both starts use the project's brief
   * if present, otherwise the bundled brief, followed by the autonomy level. Throws EvolutionError
   * with the setting `off`, an invalid `evolution` or `autonomy`, or while a candidate or proposal
   * waits for the user's answer. A running canary waits for measures. RunnerError passes on.
   * Without `pick` the coach starts with the runner's defaults.
   */
  startCoach(pick?: CoachPick): Promise<{ terminal: string }>;
  /**
   * After the merge of a run: starts a coach session in the project's folder when the setting
   * asks for one, or while a canary runs and the setting is not `off`, so the coach compares its
   * items; never while a candidate or proposal waits for the user's answer. Never throws for
   * an invalid setting or a refusing runner: the merge stands, the outcome says why.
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
