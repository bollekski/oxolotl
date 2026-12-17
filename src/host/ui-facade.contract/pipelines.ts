// What the editor's page "Pipelines" and the worker say: each pipeline with its coordinator and
// steps, the agents to pick from with the models and efforts to offer, and saving who works them.
import type {
  AgentSetup,
  StepKind,
} from "../../logic/pipeline.contract/index.ts";
import {
  type ProjectRequest,
  parseProjectRequest,
  type WorkspaceProblem,
} from "./project.ts";

export const pipelineRequests = {
  pipelinesList: "pipelines.list",
  pipelinesSetups: "pipelines.setups",
  pipelinesSave: "pipelines.save",
} as const;

export type { AgentSetup };

/** A step of a pipeline, the fix step included, with who works it. */
export type StepSetup = AgentSetup & {
  id: string;
  kind: StepKind;
  /** The step file, relative to the project root. */
  stepFile: string;
  /** The other usable pipelines that list the step too, which a change reaches as well. */
  sharedWith: string[];
};

/** A pipeline whose setups the page edits, or why it cannot be used, which `runs.check` explains. */
export type EditablePipeline =
  | {
      kind: "usable";
      name: string;
      /** The pipeline file, relative to the project root. */
      pipelineFile: string;
      coordinator: AgentSetup;
      /** In the order of the pipeline, the fix step last. */
      steps: StepSetup[];
    }
  | { kind: "unusable"; name: string; cause: string };

/** An installed agent with the models and efforts to offer; null efforts: it takes none. */
export type AgentOffer = {
  agent: string;
  models: string[];
  efforts: string[] | null;
  /** Per-model levels for agents offering several models. */
  effortsByModel?: Record<string, string[] | null>;
};

export type AgentOffers =
  | { kind: "agents"; agents: AgentOffer[] }
  | { kind: "error"; cause: string };

type ListedPipelines = {
  kind: "pipelines";
  pipelines: EditablePipeline[];
  /** The agent a step or coordinator without one runs as. */
  defaultAgent: string;
};

type UnlistedPipelines =
  | { kind: "error"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** `pipelines.list`: every pipeline of the project, none for a project without a pipeline file. */
export type PipelinesList = ListedPipelines | UnlistedPipelines;

/** `pipelines.setups`: the pipelines and the installed agents, which the runner is asked for. */
export type PipelinesSetups =
  | (ListedPipelines & { agents: AgentOffers })
  | UnlistedPipelines;

/** `pipelines.save`: the pipeline, its coordinator and each of its steps by id, with new setups. */
export type SaveSetupsRequest = ProjectRequest & {
  pipeline: string;
  coordinator: AgentSetup;
  steps: Record<string, AgentSetup>;
};

/** `pipelines.save`: the files written, or why not. */
export type SetupsSaved =
  | {
      kind: "saved";
      /** The files written, relative to the project root. */
      files: string[];
    }
  | { kind: "refused"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

const isTextOrNull = (value: unknown): value is string | null =>
  value === null || (typeof value === "string" && value.trim() !== "");

function isAgentSetup(value: unknown): value is AgentSetup {
  if (typeof value !== "object" || value === null) return false;
  const { agent, model, effort } = value as Record<string, unknown>;
  return isTextOrNull(agent) && isTextOrNull(model) && isTextOrNull(effort);
}

const setupOf = ({ agent, model, effort }: AgentSetup): AgentSetup => ({
  agent,
  model,
  effort,
});

/** Parses the input of `pipelines.save`; throws with the input it got for anything else. */
export function parseSaveSetupsRequest(input: unknown): SaveSetupsRequest {
  const { project } = parseProjectRequest(input);
  const { pipeline, coordinator, steps } = input as Record<string, unknown>;
  if (
    typeof pipeline !== "string" ||
    pipeline === "" ||
    !isAgentSetup(coordinator) ||
    typeof steps !== "object" ||
    steps === null ||
    Array.isArray(steps) ||
    !Object.values(steps).every(isAgentSetup)
  )
    throw new Error(
      `pipelines.save needs {"project", "pipeline": <name>, "coordinator": {"agent", "model", "effort"}, "steps": {<step>: {"agent", "model", "effort"}}}, each value a non-empty text or null, got ${JSON.stringify(input)}. Send the setups of the page.`,
    );
  return {
    project,
    pipeline,
    coordinator: setupOf(coordinator),
    steps: Object.fromEntries(
      Object.entries(steps as Record<string, AgentSetup>).map(([id, setup]) => [
        id,
        setupOf(setup),
      ]),
    ),
  };
}
