import {
  candidateStepsDir,
  proposalFile,
  stepExtension,
  stepsDir,
} from "../../cross-cutting/product.model/index.ts";
import type {
  EvolutionSettings,
  ProjectEvolutionSettings,
  ProjectSettings,
  StepSettings,
} from "../../data/project-settings.contract/index.ts";
import type {
  Evolution,
  EvolutionFinding,
  StepPart,
} from "../evolution.contract/index.ts";

// docs/evolution.md, "Candidate and history": at most one candidate, a copy of an existing step
// with exactly one change, a sentence of the brief or one field of the frontmatter, and a proposal
// beside it. The gate checks the files, since no runner enforces the coach's rights yet.

type EvolutionDependencies = {
  settings: Pick<ProjectSettings, "steps"> & ProjectEvolutionSettings;
};

export function createEvolution({
  settings,
}: EvolutionDependencies): Evolution {
  return {
    check: async () => {
      const [steps, evolution] = await Promise.all([
        settings.steps(),
        settings.evolution(),
      ]);
      return findingsOf(steps, evolution);
    },
  };
}

function findingsOf(
  steps: StepSettings[],
  { candidates, proposal, history }: EvolutionSettings,
): EvolutionFinding[] {
  return [
    ...extraCandidates(candidates),
    ...candidates.flatMap((candidate) => candidateFindings(candidate, steps)),
    ...missingProposal(candidates, proposal),
    ...history.lines.flatMap((text, index) =>
      historyLineFindings(history.file, index + 1, text),
    ),
  ];
}

function extraCandidates(candidates: StepSettings[]): EvolutionFinding[] {
  if (candidates.length < 2) return [];
  return [
    {
      severity: "error",
      id: candidateStepsDir,
      file: candidateStepsDir,
      rule: "extra-candidate",
      candidates: candidates.map(({ file }) => file),
    },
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
  candidates: StepSettings[],
  proposal: boolean,
): EvolutionFinding[] {
  if (candidates.length === 0 || proposal) return [];
  return [
    {
      severity: "error",
      id: proposalFile,
      file: proposalFile,
      rule: "candidate-without-proposal",
    },
  ];
}

// `<date> <step> promoted|rejected <one-line reason>`, the date as YYYY-MM-DD.
const historyLine =
  /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01]) \S+ (promoted|rejected) \S/;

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
