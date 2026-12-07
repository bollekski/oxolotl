import {
  candidateStepsDir,
  stepExtension,
} from "../../cross-cutting/product.model/index.ts";
import type {
  EvolutionSettings,
  ProposalSettings,
  StepSettings,
} from "../../data/project-settings.contract/index.ts";
import type {
  Canary,
  CandidateChange,
  EvolutionFinding,
  StepPart,
} from "../evolution.contract/index.ts";

// The canary of docs/evolution.md, "Measuring a candidate": the user's answer canary writes
// `canary: <YYYY-MM-DD>` into the frontmatter of the proposal named after the step, which names
// `share: <n>` (one in n items), `items: <n>` (candidate items before the coach asks) and `bound`
// (the regression that ends it), which the coach needs to judge it. A candidate of a verify step never runs as canary: its verdicts
// would judge the items that measure it.

/** Whether the user answered canary on the proposal: its frontmatter carries `canary`. */
export function hasCanary(proposal: ProposalSettings): boolean {
  return Object.hasOwn(proposal.frontmatter, "canary");
}

/** The findings of each proposal's canary, in the order of the proposals. */
export function canaryFindings({
  candidates,
  proposals,
}: Pick<EvolutionSettings, "candidates" | "proposals">): EvolutionFinding[] {
  return proposals.filter(hasCanary).flatMap((proposal): EvolutionFinding[] => {
    const where = {
      severity: "error" as const,
      id: proposal.file,
      file: proposal.file,
    };
    const candidate = candidates.find(({ id }) => id === proposal.name);
    if (candidate === undefined)
      return [
        {
          ...where,
          rule: "canary-without-candidate" as const,
          proposal: proposal.name,
          candidateFile: `${candidateStepsDir}${proposal.name}${stepExtension}`,
        },
      ];
    if (candidate.kind === "verify")
      return [
        {
          ...where,
          rule: "canary-on-verify-step" as const,
          step: candidate.id,
        },
      ];
    return invalidValues(proposal).map((invalid) => ({
      ...where,
      rule: "invalid-canary" as const,
      ...invalid,
    }));
  });
}

type InvalidValue = {
  key: "canary" | "share" | "items" | "bound";
  value: string | null;
};

function invalidValues({ frontmatter }: ProposalSettings): InvalidValue[] {
  const since = frontmatter.canary ?? null;
  const share = frontmatter.share ?? null;
  const items = frontmatter.items ?? null;
  const bound = frontmatter.bound ?? null;
  return [
    ...(since !== null && isDay(since)
      ? []
      : [{ key: "canary" as const, value: since }]),
    ...(share !== null && shareOf(share) !== null
      ? []
      : [{ key: "share" as const, value: share }]),
    ...(items !== null && /^[1-9]\d*$/.test(items)
      ? []
      : [{ key: "items" as const, value: items }]),
    ...(bound !== null && bound !== ""
      ? []
      : [{ key: "bound" as const, value: bound }]),
  ];
}

const day = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

function isDay(value: string): boolean {
  return day.test(value);
}

/** One in how many items runs the candidate; null unless a whole number from 2. */
function shareOf(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const share = Number(value);
  return Number.isSafeInteger(share) && share >= 2 ? share : null;
}

/**
 * The canary of the proposal, built from its candidate and live step, which the gate found valid;
 * null for a candidate of a verify step.
 */
export function canaryOf(
  proposal: ProposalSettings,
  candidate: StepSettings,
  live: StepSettings,
  changes: StepPart[],
): Canary | null {
  if (candidate.kind === "verify") return null;
  const [part] = changes;
  const share = shareOf(proposal.frontmatter.share ?? "");
  const since = proposal.frontmatter.canary;
  if (
    changes.length !== 1 ||
    part === undefined ||
    share === null ||
    since === undefined
  )
    throw new Error(
      `evolution: the canary of ${proposal.file} passed the gate without one change and a share; a bug in src/logic/evolution/canary.ts, report it`,
    );
  return { step: live.id, change: changeOf(candidate, part), share, since };
}

function changeOf(candidate: StepSettings, part: StepPart): CandidateChange {
  switch (part) {
    case "agent":
      return { agent: candidate.agent };
    case "model":
      return { model: candidate.model };
    case "effort":
      return { effort: candidate.effort };
    case "brief":
      return { brief: candidate.brief };
    case "kind":
      throw new Error(
        `evolution: the candidate ${candidate.file} changes its kind and passed the gate; a bug in src/logic/evolution/canary.ts, report it`,
      );
  }
}
