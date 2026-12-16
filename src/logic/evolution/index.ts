import {
  evolutionHistoryFile,
  proposalExtension,
  proposalsDir,
  stepExtension,
  stepsDir,
} from "../../cross-cutting/product.model/index.ts";
import type {
  EvolutionSettings,
  ProjectEvolutionSettings,
  ProjectSettings,
  ProposalSettings,
  StepSettings,
} from "../../data/project-settings.contract/index.ts";
import {
  RunCheckoutError,
  type RunCheckouts,
} from "../../data/run-checkouts.contract/index.ts";
import {
  type AutonomyLevel,
  type Canary,
  type CoachPick,
  type CoachStart,
  type Evolution,
  EvolutionError,
  type EvolutionFinding,
  type EvolutionTrigger,
  maxRounds,
  type StepPart,
} from "../evolution.contract/index.ts";
import { type Runner, RunnerError } from "../runner.contract/index.ts";
import { type Work, WorkError } from "../work.contract/index.ts";
import { canaryFindings, canaryOf, hasCanary } from "./canary.ts";
import { bundledCoachBrief } from "./coach-brief.ts";

// docs/evolution.md, "Candidate and history": at most one candidate per step, a copy of an
// existing step with exactly one change, a sentence of the brief or one field of the frontmatter,
// and a proposal named after the step. The gate checks the files, since no runner enforces the
// coach's rights yet.

type EvolutionDependencies = {
  settings: Pick<ProjectSettings, "steps"> & ProjectEvolutionSettings;
  runner: Pick<Runner, "launchAgent">;
  /** The project's folder, where a coach session works. */
  workspace: string;
  /** The items, for the threshold. */
  work: Pick<Work, "status">;
  /** The project's history, for the threshold. */
  checkouts: Pick<RunCheckouts, "lastCommitOf" | "isAncestor">;
};

export function createEvolution(
  dependencies: EvolutionDependencies,
): Evolution {
  const { settings } = dependencies;
  return {
    check: async () => {
      const [setting, autonomy, steps, evolution] = await Promise.all([
        settings.evolutionSetting(),
        settings.autonomySetting(),
        settings.steps(),
        settings.evolution(),
      ]);
      return [
        ...settingFindings(setting.file, setting.value),
        ...autonomyFindings(autonomy.file, autonomy.value),
        ...findingsOf(steps, evolution),
      ];
    },
    canaries: async () => {
      const [steps, evolution] = await Promise.all([
        settings.steps(),
        settings.evolution(),
      ]);
      return canariesOf(steps, evolution);
    },
    coachStatus: async () => {
      const trigger = await triggerOf(settings);
      const autonomy = await autonomyOf(settings);
      const waiting =
        trigger.kind === "off"
          ? null
          : pendingAnswerOf(await settings.evolution());
      return { trigger, autonomy, waiting };
    },
    startCoach: (pick) => startCoach(dependencies, pick),
    afterMerge: () => afterMerge(dependencies),
  };
}

async function startCoach(
  { settings, runner, workspace }: EvolutionDependencies,
  pick?: CoachPick,
): Promise<{ terminal: string }> {
  const trigger = await triggerOf(settings);
  if (trigger.kind === "off")
    throw new EvolutionError(
      `The setting evolution is off in ${(await settings.evolutionSetting()).file}, so no coach session starts. Set it to "on-demand", "after-run" or {"threshold": <items>} to let the coach work.`,
    );
  const level = await autonomyOf(settings);
  const evolution = await settings.evolution();
  const waiting = pendingAnswerOf(evolution);
  if (waiting !== null)
    throw new EvolutionError(
      `${waiting} waits for your answer, so no coach session starts. Answer the coach first: promote, reject, or say what to do instead.`,
    );
  return launchCoach(runner, workspace, evolution.coachBrief, level, pick);
}

async function afterMerge(
  dependencies: EvolutionDependencies,
): Promise<CoachStart> {
  const { settings, runner, workspace } = dependencies;
  try {
    const trigger = await triggerOf(settings);
    const level = await autonomyOf(settings);
    const evolution = await settings.evolution();
    const canaryRuns = evolution.proposals.some(hasCanary);
    if (
      trigger.kind === "off" ||
      !(canaryRuns || (await dueAfterMerge(dependencies, trigger)))
    )
      return { outcome: "not-due", trigger: trigger.kind };
    const waiting = pendingAnswerOf(evolution);
    if (waiting !== null) return { outcome: "answer-pending", file: waiting };
    const { terminal } = await launchCoach(
      runner,
      workspace,
      evolution.coachBrief,
      level,
    );
    return { outcome: "started", terminal };
  } catch (error) {
    if (
      error instanceof EvolutionError ||
      error instanceof RunnerError ||
      error instanceof RunCheckoutError ||
      error instanceof WorkError
    )
      return { outcome: "refused", reason: error.message };
    throw error;
  }
}

/** Whether the setting asks for a coach session after this merge. */
async function dueAfterMerge(
  dependencies: EvolutionDependencies,
  trigger: EvolutionTrigger,
): Promise<boolean> {
  switch (trigger.kind) {
    case "off":
    case "on-demand":
      return false;
    case "after-run":
      return true;
    case "threshold":
      return (await finishedSinceLastAnswer(dependencies)) >= trigger.items;
  }
}

/**
 * The items with delivery `verified` whose verdict commit came after the last line of the history,
 * every one without a history. The coach decides whether a finding recurs in them.
 */
async function finishedSinceLastAnswer({
  work,
  checkouts,
}: EvolutionDependencies): Promise<number> {
  const [items, lastAnswer] = await Promise.all([
    work.status(true),
    checkouts.lastCommitOf(evolutionHistoryFile),
  ]);
  const verdicts = items.flatMap(({ delivery, record }) => {
    const commit = record?.verified?.split(" ")[0];
    return delivery === "verified" && commit !== undefined ? [commit] : [];
  });
  if (lastAnswer === null) return verdicts.length;
  const earlier = await Promise.all(
    verdicts.map((commit) => checkouts.isAncestor(commit, lastAnswer)),
  );
  return earlier.filter((before) => !before).length;
}

async function launchCoach(
  runner: Pick<Runner, "launchAgent">,
  workspace: string,
  brief: string | null,
  level: AutonomyLevel,
  pick?: CoachPick,
): Promise<{ terminal: string }> {
  const coachBrief = brief ?? bundledCoachBrief;
  const { handle } = await runner.launchAgent({
    workspace,
    ...(pick ?? { agent: null, model: null, effort: null }),
    prompt: `${coachBrief.trimEnd()}\n\nThe autonomy level of this project is ${level}.\n`,
  });
  return { terminal: handle };
}

/**
 * The first candidate or proposal that waits for the user's answer; null when none waits. A proposal
 * whose canary runs, and its candidate, wait for the canary's measures instead.
 */
function pendingAnswerOf({
  candidates,
  proposals,
}: EvolutionSettings): string | null {
  const measured = proposals.filter(hasCanary).map(({ name }) => name);
  const candidate = candidates.find(({ id }) => !measured.includes(id));
  const proposal = proposals.find((waiting) => !hasCanary(waiting));
  return candidate?.file ?? proposal?.file ?? null;
}

/** The canaries that run; throws EvolutionError for one the gate refuses. */
function canariesOf(
  steps: StepSettings[],
  evolution: EvolutionSettings,
): Canary[] {
  return evolution.proposals.filter(hasCanary).flatMap((proposal) => {
    const candidate = evolution.candidates.find(
      ({ id }) => id === proposal.name,
    );
    const live = steps.find(({ id }) => id === proposal.name);
    if (candidate?.kind === "verify") return [];
    const findings = [
      ...(candidate === undefined || live === undefined
        ? []
        : candidateFindings(candidate, steps)),
      ...canaryFindings({ ...evolution, proposals: [proposal] }),
    ];
    if (candidate === undefined || live === undefined || findings.length > 0)
      throw new EvolutionError(
        `The canary of ${proposal.file} cannot run: ${findings.map(({ rule }) => rule).join(", ") || "candidate-unknown-step"}. Run check, fix what it reports, or remove the line canary from the proposal to end the canary.`,
      );
    const canary = canaryOf(
      proposal,
      candidate,
      live,
      changedParts(live, candidate),
    );
    return canary === null ? [] : [canary];
  });
}

const simpleTriggers = ["off", "on-demand", "after-run"] as const;

/** The setting `evolution`; throws EvolutionError for an invalid one, which check reports. */
async function triggerOf(
  settings: ProjectEvolutionSettings,
): Promise<EvolutionTrigger> {
  const { file, value } = await settings.evolutionSetting();
  const trigger = parsedTrigger(value);
  if (trigger !== null) return trigger;
  throw new EvolutionError(
    `${file}: evolution is ${JSON.stringify(value)}. Write "off", "on-demand", "after-run" or {"threshold": <items>} with a whole number of items from 1.`,
  );
}

/** The trigger the value states; off without the key; null for an invalid value. */
function parsedTrigger(value: unknown): EvolutionTrigger | null {
  if (value === undefined) return { kind: "off" };
  const simple = simpleTriggers.find((kind) => kind === value);
  if (simple !== undefined) return { kind: simple };
  if (!isThreshold(value)) return null;
  const items = value.threshold;
  return Number.isSafeInteger(items) && typeof items === "number" && items >= 1
    ? { kind: "threshold", items }
    : null;
}

function isThreshold(value: unknown): value is { threshold: unknown } {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).length === 1 &&
    "threshold" in value
  );
}

const autonomyLevels: readonly AutonomyLevel[] = [2, 3];

/** The setting `autonomy`; level 2 without the key; throws EvolutionError for an invalid one. */
async function autonomyOf(
  settings: ProjectEvolutionSettings,
): Promise<AutonomyLevel> {
  const { file, value } = await settings.autonomySetting();
  const level = parsedAutonomy(value);
  if (level !== null) return level;
  throw new EvolutionError(
    `${file}: autonomy is ${JSON.stringify(value)}. Write 2 (the coach proposes, you decide) or 3 (the coach promotes a candidate of agent, model or effort that measures better), or remove the key for level 2.`,
  );
}

function parsedAutonomy(value: unknown): AutonomyLevel | null {
  if (value === undefined) return 2;
  return autonomyLevels.find((level) => level === value) ?? null;
}

function autonomyFindings(file: string, value: unknown): EvolutionFinding[] {
  if (parsedAutonomy(value) !== null) return [];
  return [
    {
      severity: "error",
      id: file,
      file,
      rule: "unknown-autonomy",
      value: JSON.stringify(value),
    },
  ];
}

function settingFindings(file: string, value: unknown): EvolutionFinding[] {
  if (parsedTrigger(value) !== null) return [];
  const where = { severity: "error" as const, id: file, file };
  const shown = JSON.stringify(value);
  return [
    value === "threshold" || isThreshold(value)
      ? { ...where, rule: "evolution-threshold-without-number", value: shown }
      : { ...where, rule: "unknown-evolution", value: shown },
  ];
}

function findingsOf(
  steps: StepSettings[],
  { candidates, proposals, history, rounds }: EvolutionSettings,
): EvolutionFinding[] {
  return [
    ...candidates.flatMap((candidate) => candidateFindings(candidate, steps)),
    ...candidates.flatMap((candidate) => missingProposal(candidate, proposals)),
    ...canaryFindings({ candidates, proposals }),
    ...history.lines.flatMap((text, index) =>
      historyLineFindings(history.file, index + 1, text),
    ),
    ...roundsFindings(rounds.file, rounds.lines),
  ];
}

function candidateFindings(
  candidate: StepSettings,
  steps: StepSettings[],
): EvolutionFinding[] {
  const where = {
    severity: "error" as const,
    id: candidate.file,
    file: candidate.file,
    step: candidate.id,
  };
  const live = steps.find((step) => step.id === candidate.id);
  if (live === undefined) {
    return [
      {
        ...where,
        rule: "candidate-unknown-step",
        stepFile: `${stepsDir}${candidate.id}${stepExtension}`,
      },
    ];
  }
  const changes = changedParts(live, candidate);
  return [
    ...(changes.includes("kind")
      ? [
          {
            ...where,
            rule: "candidate-changes-kind" as const,
            from: live.kind,
            to: candidate.kind,
          },
        ]
      : []),
    ...(changes.length > 1
      ? [{ ...where, rule: "candidate-several-changes" as const, changes }]
      : []),
    ...(changes.length === 0
      ? [{ ...where, rule: "candidate-unchanged" as const }]
      : []),
  ];
}

const stepParts: readonly StepPart[] = [
  "kind",
  "agent",
  "model",
  "effort",
  "brief",
];

function changedParts(live: StepSettings, candidate: StepSettings): StepPart[] {
  return stepParts.filter((part) => live[part] !== candidate[part]);
}

function missingProposal(
  candidate: StepSettings,
  proposals: ProposalSettings[],
): EvolutionFinding[] {
  const proposal = `${proposalsDir}${candidate.id}${proposalExtension}`;
  if (proposals.some(({ file }) => file === proposal)) return [];
  return [
    {
      severity: "error",
      id: proposal,
      file: proposal,
      rule: "candidate-without-proposal",
      step: candidate.id,
    },
  ];
}

// `<date> <proposal> promoted|rejected <one-line reason>`, the date as YYYY-MM-DD.
const historyLine =
  /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01]) \S+ (promoted|rejected) \S/;

const roundsTarget = /^target: \S/;

/**
 * The rounds file of a level-3 series: a first line `target: <measures that pass>`, then one line
 * per round in the form of a history line, at most maxRounds.
 */
function roundsFindings(file: string, lines: string[]): EvolutionFinding[] {
  const written = lines
    .map((text, index) => ({ text, line: index + 1 }))
    .filter(({ text }) => text.trim() !== "");
  const first = written[0];
  if (first === undefined) return [];
  const where = { severity: "error" as const, id: file, file };
  const hasTarget = roundsTarget.test(first.text);
  const rounds = hasTarget ? written.slice(1) : written;
  return [
    ...(hasTarget
      ? []
      : [{ ...where, rule: "rounds-without-target" as const }]),
    ...rounds
      .filter(({ text }) => !historyLine.test(text))
      .map(({ text, line }) => ({
        ...where,
        rule: "invalid-round-line" as const,
        line,
        text,
      })),
    ...(rounds.length > maxRounds
      ? [
          {
            ...where,
            rule: "too-many-rounds" as const,
            rounds: rounds.length,
            limit: maxRounds,
          },
        ]
      : []),
  ];
}

function historyLineFindings(
  file: string,
  line: number,
  text: string,
): EvolutionFinding[] {
  if (text.trim() === "" || historyLine.test(text)) return [];
  return [
    {
      severity: "error",
      id: file,
      file,
      rule: "invalid-history-line",
      line,
      text,
    },
  ];
}
