import type { SkillMap } from "../../data/project-settings.contract/index.ts";
import type { AgentCatalog } from "../agent-catalog.contract/index.ts";
import type { Step, StepKind } from "../pipeline.contract/index.ts";
import type { Runner } from "../runner.contract/index.ts";
import type { ItemContent } from "../work.contract/index.ts";

/** A skill's call in the syntax of the agent that starts it. */
export type SkillInvocation = (skill: string) => string;

/**
 * The skill the step starts: a build or fix step the item's own skill first; then the mapped skill
 * of the step's purpose; without a purpose the choice by kind, the item's effective skill for a
 * build, `skills.verify` for a verify and `skills.fix` for a fix step.
 */
export function skillOf(
  step: { kind: StepKind; purpose: Step["purpose"] },
  item: ItemContent,
  skills: SkillMap | undefined,
): string | undefined {
  const own =
    item.effectiveSkill?.source === "item"
      ? item.effectiveSkill.name
      : undefined;
  if (step.kind !== "verify" && own !== undefined) return own;
  if (step.purpose !== null) return skills?.[step.purpose];
  switch (step.kind) {
    case "build":
      return item.effectiveSkill?.name;
    case "verify":
      return skills?.verify;
    case "fix":
      return skills?.fix;
  }
}

/** How the agent of the step, or the runner's default agent, calls a skill. */
export function skillInvocationFor(
  runner: Pick<Runner, "defaultAgent">,
  agents: Pick<AgentCatalog, "skillInvocation">,
  { agent }: Pick<Step, "agent">,
): SkillInvocation {
  return (skill) => agents.skillInvocation(agent ?? runner.defaultAgent, skill);
}
