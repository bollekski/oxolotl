// The worker's answers to the editor's page "Pipelines": the coordinator and steps of every
// pipeline with the agents to pick from, and saving who works them.
import type { ModelCatalog } from "../../logic/agent-catalog.contract/index.ts";
import {
  everyStep,
  type Fix,
  MissingPipelinesError,
  type Pipeline,
  PipelineError,
  type Pipelines,
} from "../../logic/pipeline.contract/index.ts";
import {
  type EditablePipeline,
  type PipelinesList,
  type PipelinesSetups,
  parseProjectRequest,
  parseSaveSetupsRequest,
  pipelineRequests,
  type SaveSetupsRequest,
  type SetupsSaved,
} from "../ui-facade.contract/index.ts";
import { agentOffers } from "./agent-offers.ts";
import type { PipelinesOf } from "./compose.ts";
import type { UiContext } from "./context.ts";
import type { IsUnreadableStore } from "./run.ts";
import type { RunnerOf } from "./run-now.ts";
import { handleInProject } from "./workspace.ts";

/** What these answers need of the project; index.ts binds it from ProjectServices. */
type PipelinesStore = {
  pipelinesOf: PipelinesOf;
  runnerOf: RunnerOf;
  /** What oxolotl knows of the agents the runner starts. */
  agents: ModelCatalog;
  unreadable: IsUnreadableStore;
};

export function handlePipelineRequests(
  ui: UiContext,
  store: PipelinesStore,
): void {
  const handle = handleInProject(ui);
  handle(pipelineRequests.pipelinesList, parseProjectRequest, (dir) =>
    listOf(dir, store),
  );
  handle(pipelineRequests.pipelinesSetups, parseProjectRequest, (dir) =>
    setupsOf(dir, store),
  );
  handle(
    pipelineRequests.pipelinesSave,
    parseSaveSetupsRequest,
    (dir, request) => save(dir, request, store),
  );
}

async function setupsOf(
  projectDir: string,
  store: PipelinesStore,
): Promise<PipelinesSetups> {
  const [list, agents] = await Promise.all([
    listOf(projectDir, store),
    agentOffers(store.runnerOf(projectDir), store.agents),
  ]);
  return list.kind === "pipelines" ? { ...list, agents } : list;
}

async function listOf(
  projectDir: string,
  store: PipelinesStore,
): Promise<PipelinesList> {
  const pipelines = store.pipelinesOf(projectDir);
  let names: string[];
  try {
    names = await pipelines.names();
  } catch (error) {
    if (error instanceof MissingPipelinesError) names = [];
    else if (store.unreadable(error))
      return { kind: "error", cause: error.message };
    else throw error;
  }
  const loaded = await Promise.all(
    names.map((name) => loadedOf(pipelines, name)),
  );
  const usable = loaded.filter(
    (entry): entry is Pipeline => !("cause" in entry),
  );
  return {
    kind: "pipelines",
    pipelines: loaded.map((entry) => editableOf(entry, usable)),
    defaultAgent: store.runnerOf(projectDir).defaultAgent,
  };
}

async function loadedOf(
  pipelines: Pipelines,
  name: string,
): Promise<Pipeline | { name: string; cause: string }> {
  try {
    return await pipelines.pipeline(name);
  } catch (error) {
    if (error instanceof PipelineError) return { name, cause: error.message };
    throw error;
  }
}

function editableOf(
  entry: Pipeline | { name: string; cause: string },
  usable: Pipeline[],
): EditablePipeline {
  if ("cause" in entry)
    return { kind: "unusable", name: entry.name, cause: entry.cause };
  const lists = (other: Pipeline, id: string) =>
    everyStep(other).some((step) => step.id === id);
  const stepOf = (
    {
      id,
      file,
      agent,
      model,
      effort,
    }: Pick<Fix, "id" | "file" | "agent" | "model" | "effort">,
    kind: Pipeline["steps"][number]["kind"] | "fix",
  ) => ({
    id,
    kind,
    stepFile: file,
    agent,
    model,
    effort,
    sharedWith: usable
      .filter((other) => other.name !== entry.name && lists(other, id))
      .map((other) => other.name),
  });
  return {
    kind: "usable",
    name: entry.name,
    pipelineFile: entry.file,
    coordinator: entry.coordinator,
    steps: [
      ...entry.steps.map((step) => stepOf(step, step.kind)),
      ...(entry.fix === null ? [] : [stepOf(entry.fix, "fix")]),
    ],
  };
}

async function save(
  projectDir: string,
  { pipeline, coordinator, steps }: SaveSetupsRequest,
  store: PipelinesStore,
): Promise<SetupsSaved> {
  try {
    const files = await store
      .pipelinesOf(projectDir)
      .saveSetups(pipeline, { coordinator, steps });
    return { kind: "saved", files };
  } catch (error) {
    if (error instanceof PipelineError || store.unreadable(error))
      return { kind: "refused", cause: error.message };
    throw error;
  }
}
