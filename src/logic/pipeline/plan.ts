import type { ProjectContext } from "../../data/project-settings.contract/index.ts";
import type { AgentCatalog } from "../agent-catalog.contract/index.ts";
import {
  type Pipeline,
  PipelineError,
  type Step,
} from "../pipeline.contract/index.ts";
import type { PlannedTask, Runner } from "../runner.contract/index.ts";
import type { ItemContent } from "../work.contract/index.ts";
import { taskBriefOf } from "./brief.ts";
import { skillInvocationFor } from "./step-skill.ts";

// The plan of a run (ADR-0012): one task per step, titled with the item's id
// (docs/domain-model.md, "Runs"), its brief the step's template with the placeholders filled.

/** An item of a run with the steps it gets, in dep order. */
export type PlannedItem = { content: ItemContent; steps: Step[] };

/** A task of the plan with the step and the item it comes from. */
export type PlannedStep = { step: Step; item: string; task: PlannedTask };

/**
 * The tasks of the items, one item after the other: per item one task per step it gets, and the
 * first tasks of an item wait for the last ones of the item before it.
 */
export function plannedSteps(
  items: PlannedItem[],
  context: ProjectContext,
  cli: string,
  runner: Runner,
  agents: Pick<AgentCatalog, "skillInvocation">,
): PlannedStep[] {
  const keyOf = (item: string, step: string) => `${item} ${step}`;
  return items.flatMap(({ content: item, steps }, index) => {
    const before = items[index - 1];
    const handOver =
      before === undefined
        ? []
        : lastStepsOf(before.steps).map((step) =>
            keyOf(before.content.id, step.id),
          );
    return steps.map((step) => ({
      step,
      item: item.id,
      task: {
        key: keyOf(item.id, step.id),
        title: keyOf(item.id, step.id),
        brief: taskBriefOf(
          step,
          item,
          context,
          cli,
          skillInvocationFor(runner, agents, step),
        ),
        deps:
          step.deps.length === 0
            ? handOver
            : step.deps.map((dep) => keyOf(item.id, dep)),
      },
    }));
  });
}

/** The steps no other one of these waits for. */
function lastStepsOf(steps: Step[]): Step[] {
  return steps.filter(
    (step) => !steps.some((other) => other.deps.includes(step.id)),
  );
}

/** What the run is for, as the runner finds it by (docs/domain-model.md, "Runs"). */
export function objectiveOf(items: ItemContent[]): string {
  const ids = items.map((item) => item.id).join(" ");
  return `${ids}: ${items.map((item) => item.title).join(", ")}`;
}

/**
 * Those of the steps, given in dep order, that `keep` holds for; a dep on a step left out gives
 * way to that step's own deps.
 */
export function keptSteps(
  steps: Step[],
  keep: (step: Step) => boolean,
): Step[] {
  const leftOut = new Map<string, string[]>();
  return steps.flatMap((step) => {
    const deps = [
      ...new Set(step.deps.flatMap((dep) => leftOut.get(dep) ?? [dep])),
    ];
    if (keep(step)) return [{ ...step, deps }];
    leftOut.set(step.id, deps);
    return [];
  });
}

/** Repeat every review with its dependencies on other reviews. */
export function verifySteps(pipeline: Pipeline): Step[] {
  const verify = keptSteps(
    stepsInDepOrder(pipeline),
    (step) => step.kind === "verify",
  );
  if (verify.length === 0) {
    throw new PipelineError(
      `${pipeline.file}: the pipeline "${pipeline.name}" has no verify step, so nothing can review a build. Add a verify step, or start without review.`,
    );
  }
  return verify;
}

/** The steps in an order where every dep comes first; ties keep the order of the file. */
export function stepsInDepOrder(pipeline: Pipeline): Step[] {
  const ordered: Step[] = [];
  let waiting = pipeline.steps;
  while (waiting.length > 0) {
    const done = new Set(ordered.map((step) => step.id));
    const ready = waiting.filter((step) =>
      step.deps.every((dep) => done.has(dep)),
    );
    if (ready.length === 0) {
      throw new PipelineError(
        `${pipeline.file}: the steps ${waiting.map((step) => step.id).join(", ")} wait for each other in a cycle. Remove one of their deps.`,
      );
    }
    ordered.push(...ready);
    waiting = waiting.filter((step) => !ready.includes(step));
  }
  return ordered;
}
