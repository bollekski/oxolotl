import {
  stepExtension,
  stepsDir,
} from "../../cross-cutting/product.model/index.ts";
import type { PipelineSettings } from "../../data/project-settings.contract/index.ts";
import type {
  PipelineFindingSubject,
  StepDefinition,
} from "../pipeline.contract/index.ts";

// A pipeline is valid when every step it names exists with the kind its place takes (build and
// verify steps in `steps`, a fix step in `fix` if the pipeline has one), every dep it names is one of its steps, the deps hold no cycle, and
// each step is listed once, because deps name steps by id (feature spec of the story run). No
// step id looks like a task of a fix round, `fix-<n>` or `<verify step>-<n>`, because run
// advance counts the rounds from these titles (docs/domain-model.md, "Runs").

export function findingsOf(
  pipeline: PipelineSettings,
  definitions: StepDefinition[],
): PipelineFindingSubject[] {
  return [
    ...unknownSteps(pipeline, definitions),
    ...wrongKinds(pipeline, definitions),
    ...unknownDeps(pipeline),
    ...duplicateSteps(pipeline),
    ...roundStepIds(pipeline),
    ...depCycles(pipeline),
  ];
}

function named({ steps, fix }: PipelineSettings) {
  return [
    ...steps.map(({ step }) => ({ step, place: "steps" as const })),
    ...(fix === null ? [] : [{ step: fix.step, place: "fix" as const }]),
  ];
}

function unknownSteps(
  pipeline: PipelineSettings,
  definitions: StepDefinition[],
): PipelineFindingSubject[] {
  const known = new Set(definitions.map((definition) => definition.id));
  return named(pipeline)
    .filter(({ step }) => !known.has(step))
    .map(({ step }) => ({
      rule: "unknown-step",
      step,
      stepFile: `${stepsDir}${step}${stepExtension}`,
    }));
}

function wrongKinds(
  pipeline: PipelineSettings,
  definitions: StepDefinition[],
): PipelineFindingSubject[] {
  return named(pipeline).flatMap(({ step, place }) => {
    const definition = definitions.find(({ id }) => id === step);
    if (definition === undefined) return [];
    const fits = (definition.kind === "fix") === (place === "fix");
    return fits
      ? []
      : [{ rule: "wrong-kind" as const, step, kind: definition.kind, place }];
  });
}

function unknownDeps({ steps }: PipelineSettings): PipelineFindingSubject[] {
  const known = new Set(steps.map(({ step }) => step));
  return steps.flatMap(({ step, deps }) =>
    deps
      .filter((dep) => !known.has(dep))
      .map((dep) => ({ rule: "unknown-dep" as const, step, dep })),
  );
}

function duplicateSteps({ steps }: PipelineSettings): PipelineFindingSubject[] {
  const ids = steps.map(({ step }) => step);
  return [...new Set(ids)]
    .filter((id) => ids.indexOf(id) !== ids.lastIndexOf(id))
    .map((id) => ({ rule: "duplicate-step", step: id }));
}

function roundStepIds({ steps }: PipelineSettings): PipelineFindingSubject[] {
  return steps
    .filter(({ step }) => step === "fix" || /-\d+$/.test(step))
    .map(({ step }) => ({ rule: "round-step-id", step }));
}

/** The steps no dep order reaches: those in a cycle and those waiting for one. Unknown deps count as met; unknown-dep reports them. */
function depCycles({ steps }: PipelineSettings): PipelineFindingSubject[] {
  const known = new Set(steps.map(({ step }) => step));
  const ordered = new Set<string>();
  let waiting = steps;
  let progressed = true;
  while (progressed) {
    const ready = waiting.filter(({ deps }) =>
      deps.every((dep) => ordered.has(dep) || !known.has(dep)),
    );
    for (const { step } of ready) ordered.add(step);
    waiting = waiting.filter((step) => !ready.includes(step));
    progressed = ready.length > 0;
  }
  return waiting.length === 0
    ? []
    : [
        {
          rule: "dep-cycle",
          steps: [...new Set(waiting.map(({ step }) => step))],
        },
      ];
}
