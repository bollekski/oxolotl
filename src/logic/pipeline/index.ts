import {
  pipelinesDir,
  settingsExtension,
} from "../../cross-cutting/product.model/index.ts";
import type {
  FixSettings,
  PipelineSettings,
  ProjectSettings,
} from "../../data/project-settings.contract/index.ts";
import {
  type AgentSetup,
  defaultPipelineName,
  everyStep,
  type Fix,
  MissingPipelinesError,
  type Pipeline,
  PipelineError,
  type PipelineFinding,
  type PipelineFindingSubject,
  type PipelineSetups,
  type Pipelines,
  type StepDefinition,
} from "../pipeline.contract/index.ts";
import { starterPipeline, starterSteps } from "./starter.ts";
import { findingsOf } from "./validate.ts";

export { coordinatorEvents } from "./hook-events.ts";
export { createRuns, type RunsDependencies } from "./runs.ts";
export { createSessions, type SessionsDependencies } from "./sessions.ts";

export function createPipelines(settings: ProjectSettings): Pipelines {
  const read = async () => {
    const [files, definitions] = await Promise.all([
      settings.pipelines(),
      settings.steps(),
    ]);
    return { files, definitions };
  };
  return {
    pipeline: async (name) => {
      const { files, definitions } = await read();
      return pipelineOf(sourceOf(files, name), definitions);
    },
    names: async () => {
      const files = await settings.pipelines();
      if (files.length === 0) throw missingPipelines();
      return knownNames(files);
    },
    writeStarter: async () => {
      const written = [
        ...(await Promise.all(starterSteps.map(settings.createStep))),
        await settings.createPipeline(starterPipeline),
      ];
      return written.filter((file) => file !== null);
    },
    check: async () => {
      const { files, definitions } = await read();
      if (files.length === 0) return [missingPipelineFinding()];
      return files.flatMap((file) =>
        findingsOf(file, definitions).map(
          (subject): PipelineFinding => ({
            severity: "error",
            pipeline: file.name,
            file: file.file,
            ...subject,
          }),
        ),
      );
    },
    saveSetups: async (name, setups) => {
      const { files, definitions } = await read();
      const source = sourceOf(files, name);
      const pipeline = pipelineOf(source, definitions);
      assertSameSteps(pipeline, setups);
      const written: string[] = [];
      if (!sameSetup(pipeline.coordinator, setups.coordinator)) {
        const { file: _, ...rest } = source;
        written.push(
          await settings.writePipeline({
            ...rest,
            coordinator: setups.coordinator,
          }),
        );
      }
      for (const step of everyStep(pipeline)) {
        const setup = setups.steps[step.id];
        if (setup === undefined || sameSetup(step, setup)) continue;
        const definition = definitionOf(definitions, step.id);
        written.push(
          await settings.writeStep({
            id: definition.id,
            kind: definition.kind,
            purpose: definition.purpose,
            brief: definition.brief,
            ...setup,
          }),
        );
      }
      return written;
    },
  };
}

function definitionOf(
  definitions: StepDefinition[],
  id: string,
): StepDefinition {
  const definition = definitions.find((candidate) => candidate.id === id);
  if (definition === undefined)
    throw new Error(
      `pipeline: the usable pipeline names the step ${id} without a definition; a bug in src/logic/pipeline/validate.ts, report it`,
    );
  return definition;
}

function sameSetup(a: AgentSetup, b: AgentSetup): boolean {
  return a.agent === b.agent && a.model === b.model && a.effort === b.effort;
}

/** The setups name the same steps as the pipeline, the fix step included, each once. */
function assertSameSteps(pipeline: Pipeline, setups: PipelineSetups): void {
  const before = everyStep(pipeline)
    .map((step) => step.id)
    .sort();
  const after = Object.keys(setups.steps).sort();
  if (before.join("\n") !== after.join("\n"))
    throw new PipelineError(
      `The pipeline "${pipeline.name}" has the steps ${before.join(", ")}, the change names ${after.join(", ")}. Change agent, model and effort of its steps only.`,
    );
}

function sourceOf(files: PipelineSettings[], name: string): PipelineSettings {
  const file = files.find((pipeline) => pipeline.name === name);
  if (file !== undefined) return file;
  if (files.length === 0) throw missingPipelines();
  const add =
    name === defaultPipelineName
      ? `run init, which writes ${pipelineFileOf(name)} and its missing steps`
      : `add ${pipelineFileOf(name)}`;
  throw new PipelineError(
    `No pipeline "${name}": ${pipelineFileOf(name)} is missing. Known: ${knownNames(files).join(", ")}. Name one of them, or ${add}.`,
  );
}

function pipelineFileOf(name: string): string {
  return `${pipelinesDir}${name}${settingsExtension}`;
}

function missingPipelineFinding(): PipelineFinding {
  return {
    severity: "error",
    rule: "missing-pipeline",
    pipeline: defaultPipelineName,
    file: pipelineFileOf(defaultPipelineName),
  };
}

function missingPipelines(): MissingPipelinesError {
  return new MissingPipelinesError(
    `The project has no pipeline file under ${pipelinesDir}. Run init, which writes ${pipelineFileOf(defaultPipelineName)} and its steps.`,
  );
}

function pipelineOf(
  source: PipelineSettings,
  definitions: StepDefinition[],
): Pipeline {
  const [finding] = findingsOf(source, definitions);
  if (finding !== undefined) {
    throw new PipelineError(
      `${source.file}: the pipeline "${source.name}" is invalid: ${problemOf(finding)}`,
    );
  }
  return {
    name: source.name,
    file: source.file,
    coordinator: source.coordinator,
    steps: source.steps.map(({ step, deps }) => {
      const definition = definitionOf(definitions, step);
      if (definition.kind === "fix")
        throw new Error(
          `pipeline: the usable pipeline lists the fix step ${step}; a bug in src/logic/pipeline/validate.ts, report it`,
        );
      return { ...definition, kind: definition.kind, deps };
    }),
    fix: source.fix === null ? null : fixOf(source.fix, definitions),
    merge: source.merge,
  };
}

/** What is wrong and the next step, for a command that cannot use the pipeline. */
function problemOf(finding: PipelineFindingSubject): string {
  switch (finding.rule) {
    case "unknown-step":
      return `it names the step "${finding.step}", whose file ${finding.stepFile} is missing. Write it, or run init, which writes the missing starter steps ${starterSteps.map(({ id }) => id).join(", ")}.`;
    case "dep-cycle":
      return `the steps ${finding.steps.join(", ")} wait for each other in a cycle. Remove one of their deps; check lists every finding.`;
    case "missing-pipeline":
      return "the project has no pipeline file. Run init.";
    default:
      return `${finding.rule}, step ${finding.step}. Run check and fix the file.`;
  }
}

function fixOf(
  { step, rounds }: FixSettings,
  definitions: StepDefinition[],
): Fix {
  const { kind: _, ...fix } = definitionOf(definitions, step);
  return { ...fix, rounds };
}

function knownNames(files: PipelineSettings[]): string[] {
  return files.map((file) => file.name).sort();
}
