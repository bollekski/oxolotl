import { type Canary, runsCandidate } from "../evolution.contract/index.ts";
import type { Pipeline } from "../pipeline.contract/index.ts";
import type { StoryRun } from "../runner.contract/index.ts";
import { stepNamed } from "./task-step.ts";

// A canary in a run (docs/evolution.md, "Measuring a candidate"): the item's id decides whether
// it runs the candidate of a step or the live step, so the end report names the same version the
// tasks ran.

/** The step as the item runs it: with the candidate's change when a canary gives it the candidate. */
export function withCanary<S extends { id: string }>(
  step: S,
  item: string,
  canaries: Canary[],
): S {
  const canary = canaries.find((running) => running.step === step.id);
  return canary !== undefined && runsCandidate(canary, item)
    ? { ...step, ...canary.change }
    : step;
}

/** Per canary of a step the item's run had, the end report's line that names which version ran. */
export function canaryLines(
  item: string,
  pipeline: Pipeline,
  run: StoryRun,
  canaries: Canary[],
): string[] {
  const ranSteps = run.tasks.map(
    ({ title }) => stepNamed(pipeline, title.slice(item.length + 1))?.id,
  );
  return canaries
    .filter((canary) => ranSteps.includes(canary.step))
    .map(
      (canary) =>
        `- Canary of ${canary.step} since ${canary.since}: ${runsCandidate(canary, item) ? "candidate" : "live"}`,
    );
}
