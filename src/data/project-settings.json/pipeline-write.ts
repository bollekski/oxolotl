import { join } from "node:path";
import {
  pipelinesDir,
  settingsExtension,
} from "../../cross-cutting/product.model/index.ts";
import type {
  AgentSetup,
  PipelineSettings,
  PipelineStepSettings,
} from "../project-settings.contract/index.ts";
import { writeSettingsFile } from "./file.ts";

// Writes a pipeline in the shape pipeline.ts reads (docs/components.md, "Project settings"): a
// coordinator field or dep the file would leave to the runner stays out of it.

type NewPipeline = Omit<PipelineSettings, "file">;

export async function writePipeline(
  projectDir: string,
  pipeline: NewPipeline,
): Promise<string> {
  const { file, path, source } = pipelineFileOf(projectDir, pipeline);
  await writeSettingsFile(path, source, "replace");
  return file;
}

/** Writes the pipeline only when its file does not exist yet; resolves null when it does. */
export async function createPipeline(
  projectDir: string,
  pipeline: NewPipeline,
): Promise<string | null> {
  const { file, path, source } = pipelineFileOf(projectDir, pipeline);
  return (await writeSettingsFile(path, source, "create")) ? file : null;
}

function pipelineFileOf(
  projectDir: string,
  { name, coordinator, steps, fix, merge }: NewPipeline,
) {
  const file = `${pipelinesDir}${name}${settingsExtension}`;
  const setup = setupOf(coordinator);
  const document = {
    ...(Object.keys(setup).length === 0 ? {} : { coordinator: setup }),
    steps: steps.map(stepOf),
    ...(fix === null ? {} : { fix }),
    merge,
  };
  return {
    file,
    path: join(projectDir, file),
    source: `${JSON.stringify(document, null, 2)}\n`,
  };
}

/** The fields of the setup that are set; a field left to the runner stays out. */
export function setupOf({
  agent,
  model,
  effort,
}: AgentSetup): Record<string, string> {
  const set = Object.entries({ agent, model, effort }).filter(
    (entry): entry is [string, string] => entry[1] !== null,
  );
  return Object.fromEntries(set);
}

function stepOf({ step, deps }: PipelineStepSettings) {
  return deps.length === 0 ? { step } : { step, deps };
}
