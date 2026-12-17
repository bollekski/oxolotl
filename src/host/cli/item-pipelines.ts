import {
  defaultPipelineName,
  PipelineError,
} from "../../logic/pipeline.contract/index.ts";
import type { ItemPipeline } from "../../logic/work.contract/index.ts";
import type { CheckFinding } from "./check.ts";

export function pipelineForRun(
  ids: string[],
  selections: ItemPipeline[],
): string {
  const byId = new Map(selections.map(({ id, name }) => [id, name]));
  const names = new Set(ids.map((id) => byId.get(id) ?? defaultPipelineName));
  const [name] = names;
  if (name === undefined)
    throw new PipelineError("Pass at least one item to run start.");
  if (names.size > 1)
    throw new PipelineError(
      `The items use different pipelines: ${[...names].join(", ")}. Choose one for this run with --pipeline <name>.`,
    );
  return name;
}

export function unknownItemPipelines(
  selections: ItemPipeline[],
  pipelines: { name: string }[],
): CheckFinding[] {
  const names = new Set(pipelines.map(({ name }) => name));
  return selections
    .filter(({ name }) => !names.has(name))
    .map((selection) => ({
      ...selection,
      rule: "unknown-item-pipeline",
      severity: "error",
    }));
}
