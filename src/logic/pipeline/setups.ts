import {
  NO_SETUPS,
  type RunSetups,
} from "../../data/run-checkouts.contract/index.ts";
import {
  everyStep,
  type Pipeline,
  PipelineError,
} from "../pipeline.contract/index.ts";
import { asRefusal } from "./refusal.ts";
import type { RunsDependencies } from "./runs.ts";

// Who works a run (docs/domain-model.md, "Runs"): the pipeline's coordinator and steps, unless the
// run's start set others; its record keeps them, so fix rounds and the merge follow them too.

/** The pipeline with the coordinator and the setup of each step the run sets in place of its own. */
export function withSetups(pipeline: Pipeline, setups: RunSetups): Pipeline {
  const known = everyStep(pipeline).map((step) => step.id);
  const unknown = Object.keys(setups.steps).filter((id) => !known.includes(id));
  if (unknown.length > 0) {
    throw new PipelineError(
      `The pipeline "${pipeline.name}" has no step ${unknown.join(", ")}, so the run cannot set its agent, model and effort. Name one of ${known.join(", ")}.`,
    );
  }
  const tuned = <T extends { id: string }>(step: T): T => {
    const setup = setups.steps[step.id];
    return setup === undefined ? step : { ...step, ...setup };
  };
  return {
    ...pipeline,
    coordinator: setups.coordinator ?? pipeline.coordinator,
    steps: pipeline.steps.map(tuned),
    fix: pipeline.fix === null ? null : tuned(pipeline.fix),
  };
}

/**
 * The pipeline as the run's record sets it. The pipeline file may have lost a step since the start:
 * no task of the run follows that step's setup any more, so it is left out rather than refusing the
 * run.
 */
export function withRecordedSetups(
  pipeline: Pipeline,
  setups: RunSetups,
): Pipeline {
  const known = new Set(everyStep(pipeline).map((step) => step.id));
  return withSetups(pipeline, {
    coordinator: setups.coordinator,
    steps: Object.fromEntries(
      Object.entries(setups.steps).filter(([id]) => known.has(id)),
    ),
  });
}

/**
 * The setups the run's start set, from its record. Records may be lost (docs/domain-model.md,
 * "Runs"): without one the run follows the pipeline's own.
 */
export async function setupsOfRun(
  { checkouts }: Pick<RunsDependencies, "checkouts">,
  runId: string,
): Promise<RunSetups> {
  const record = await asRefusal(checkouts.recordOf(runId));
  return record?.setups ?? NO_SETUPS;
}
