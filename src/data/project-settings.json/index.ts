import { join } from "node:path";
import { contextFile } from "../../cross-cutting/product.model/index.ts";
import type {
  ProjectEvolutionSettings,
  ProjectInitialization,
  ProjectSettings,
  ProjectStageSettings,
} from "../project-settings.contract/index.ts";
import {
  backendOf,
  contextOf,
  contextVersionIssue,
  docsOf,
  hasDeliverMapping,
  readContextMapping,
  readContextMappingIfPresent,
  scaleOf,
  stageSettingsOf,
} from "./context.ts";
import { readEvolution } from "./evolution.ts";
import type { Mapping } from "./file.ts";
import { prepareInitialization, starterContextValues } from "./initialize.ts";
import { readPipelines } from "./pipeline.ts";
import { createPipeline, writePipeline } from "./pipeline-write.ts";
import { createStep, readSteps, writeStep } from "./step.ts";

type JsonProjectSettingsSettings = {
  /** The project root, which holds the ProjectContext file and the config folder. */
  projectDir: string;
};

/** Project settings for the editor, showing init's defaults while there is no ProjectContext. */
export async function readProjectSettings(projectDir: string) {
  const stored = await readContextMappingIfPresent(projectDir);
  const document = stored ?? {
    path: join(projectDir, contextFile),
    values: starterContextValues(),
  };
  return {
    initialized: stored !== null,
    backend: backendOf(document),
    docsFolder: docsOf(document),
    stage: stageSettingsOf(document),
    scale: scaleOf(document),
  };
}

type JsonProjectSettings = ProjectSettings &
  ProjectInitialization &
  ProjectStageSettings &
  ProjectEvolutionSettings & {
    docsFolder(): Promise<string>;
    hooks(): Promise<unknown>;
    hasDeliverMapping(): Promise<boolean>;
    decisionPreference(): Promise<unknown>;
    contextVersionIssue(): Promise<ReturnType<typeof contextVersionIssue>>;
  };

/**
 * The ProjectContext and the pipelines as JSON in the project. Every call reads its file anew, for
 * a host that outlives a change of the files.
 */
export function createJsonProjectSettings(
  settings: JsonProjectSettingsSettings,
): JsonProjectSettings {
  return settingsOver(settings.projectDir, () =>
    readContextMapping(settings.projectDir),
  );
}

/**
 * Like createJsonProjectSettings, but reads the ProjectContext file once, at the first call, and
 * answers context, scale and stage settings from that one reading, so a command sees one state of
 * the file. Pipeline and step files are read per call.
 */
export function createJsonProjectSettingsReadOnce(
  settings: JsonProjectSettingsSettings,
): JsonProjectSettings {
  let reading: Promise<Mapping> | undefined;
  return settingsOver(settings.projectDir, () => {
    reading ??= readContextMapping(settings.projectDir);
    return reading;
  });
}

function settingsOver(
  projectDir: string,
  contextMapping: () => Promise<Mapping>,
): JsonProjectSettings {
  return {
    context: async () => contextOf(await contextMapping()),
    docsFolder: async () => docsOf(await contextMapping()),
    hooks: async () => (await contextMapping()).values.hooks,
    hasDeliverMapping: async () => hasDeliverMapping(await contextMapping()),
    decisionPreference: async () =>
      (await contextMapping()).values.decisionPreference,
    contextVersionIssue: async () =>
      contextVersionIssue(await contextMapping()),
    scale: async () => scaleOf(await contextMapping()),
    stageSettings: async () => stageSettingsOf(await contextMapping()),
    pipelines: () => readPipelines(projectDir),
    steps: () => readSteps(projectDir),
    evolution: () => readEvolution(projectDir),
    evolutionSetting: async () => ({
      file: contextFile,
      value: (await contextMapping()).values.evolution,
    }),
    autonomySetting: async () => ({
      file: contextFile,
      value: (await contextMapping()).values.autonomy,
    }),
    writePipeline: (pipeline) => writePipeline(projectDir, pipeline),
    writeStep: (step) => writeStep(projectDir, step),
    createPipeline: (pipeline) => createPipeline(projectDir, pipeline),
    createStep: (step) => createStep(projectDir, step),
    prepareInitialization: (values) =>
      prepareInitialization(projectDir, values),
  };
}
