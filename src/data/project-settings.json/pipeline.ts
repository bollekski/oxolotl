import { readdir } from "node:fs/promises";
import { join } from "node:path";
import {
  pipelinesDir,
  settingsExtension,
  stepExtension,
  stepsDir,
} from "../../cross-cutting/product.model/index.ts";
import {
  type AgentSetup,
  type FixSettings,
  type MergeGate,
  mergeGates,
  type PipelineSettings,
  type PipelineStepSettings,
  ProjectSettingsError,
} from "../project-settings.contract/index.ts";
import {
  invalid,
  type Mapping,
  mappingOf,
  optionalTextOf,
  parseMapping,
  readListed,
  shown,
  textOf,
  textsOf,
} from "./file.ts";

// The shape of a pipeline file (docs/components.md, "Project settings"). Whether its steps exist
// and its deps fit together decides the pipeline logic, not this reader.

export async function readPipelines(
  projectDir: string,
): Promise<PipelineSettings[]> {
  const names = await namesIn(
    join(projectDir, pipelinesDir),
    settingsExtension,
  );
  return Promise.all(names.map((name) => readPipeline(projectDir, name)));
}

/** The names of the files with the extension in the folder, without it, ordered; empty without the folder. */
export async function namesIn(
  folder: string,
  extension: string,
): Promise<string[]> {
  let entries: string[];
  try {
    entries = await readdir(folder);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return [];
    }
    throw new ProjectSettingsError(`${folder}: cannot read the folder.`, {
      cause: error,
    });
  }
  return entries
    .filter((entry) => entry.endsWith(extension))
    .map((entry) => entry.slice(0, -extension.length))
    .sort();
}

async function readPipeline(
  projectDir: string,
  name: string,
): Promise<PipelineSettings> {
  const file = `${pipelinesDir}${name}${settingsExtension}`;
  const path = join(projectDir, file);
  const document = parseMapping(await readListed(path), path);
  if (document.values.roles !== undefined) {
    // Pipelines named roles until steps carried their own agent; a silent reading would drop them.
    throw invalid(
      path,
      `roles is gone: a step names its own agent, model and effort now. Move each step into a step file ${stepsDir}<id>${stepExtension} (frontmatter kind, agent, model, effort; the brief below it), list the steps as {"step": "<id>", "deps": [...]}, write fix as {"step": "<id>", "rounds": <n>}, and the role coordinator as {"coordinator": {"agent": ...}}`,
    );
  }
  return {
    name,
    file,
    coordinator: coordinatorOf(document),
    steps: stepsOf(document),
    fix: fixOf(document),
    merge: mergeOf(document),
  };
}

/** `coordinator` names agent, model and effort, each optional; without the key, all are left to the runner. */
function coordinatorOf(document: Mapping): AgentSetup {
  const value = document.values.coordinator;
  if (value === undefined) return { agent: null, model: null, effort: null };
  return agentSetupOf(
    mappingOf(value, document.path, "coordinator"),
    "coordinator.",
  );
}

export function agentSetupOf(mapping: Mapping, where: string): AgentSetup {
  return {
    agent: optionalTextOf(mapping, "agent", where),
    model: optionalTextOf(mapping, "model", where),
    effort: optionalTextOf(mapping, "effort", where),
  };
}

/** `steps` lists each step by its id with optional deps. */
function stepsOf(document: Mapping): PipelineStepSettings[] {
  const steps = document.values.steps;
  if (!Array.isArray(steps) || steps.length === 0) {
    throw invalid(
      document.path,
      `steps is ${shown(steps)}; write a list of steps, such as [{"step": "build"}, {"step": "verify", "deps": ["build"]}]`,
    );
  }
  return steps.map((value, index) => {
    const where = `steps[${index}].`;
    const step = mappingOf(value, document.path, `steps[${index}]`);
    return {
      step: textOf(step, "step", where),
      deps: textsOf(step, "deps", where),
    };
  });
}

/** `merge` says who brings the run's branch in; required, so no run merges by a value nobody wrote. */
function mergeOf(document: Mapping): MergeGate {
  if (document.values.gates !== undefined) {
    // Pipelines carried gates per risk level until the merge gate became a key of its own and the
    // review a step; a silent reading would drop them.
    throw invalid(
      document.path,
      'gates is gone: write "merge": "auto" or "human" in its place, and list a verify step whose brief asks for the review you want',
    );
  }
  const merge = document.values.merge;
  const known = mergeGates.find((gate) => gate === merge);
  if (known === undefined) {
    throw invalid(
      document.path,
      `merge is ${shown(merge)}; write one of ${mergeGates.map((gate) => JSON.stringify(gate)).join(", ")}: "auto" merges the run's branch once every item is verified, "human" leaves the merge to the user`,
    );
  }
  return known;
}

/** `fix` names the step of the fix rounds and their number; without the key, the pipeline has none. */
function fixOf(document: Mapping): FixSettings | null {
  if (document.values.fix === undefined) return null;
  const fix = mappingOf(
    document.values.fix,
    document.path,
    'fix, such as {"fix": {"step": "fix", "rounds": 2}},',
  );
  return { step: textOf(fix, "step", "fix."), rounds: roundsOf(fix) };
}

function roundsOf(fix: Mapping): number {
  const rounds = fix.values.rounds;
  if (typeof rounds !== "number" || !Number.isInteger(rounds) || rounds < 0) {
    throw invalid(
      fix.path,
      `fix.rounds is ${shown(rounds)}; write a whole number of 0 or more`,
    );
  }
  return rounds;
}
