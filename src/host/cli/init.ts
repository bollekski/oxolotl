import { cliName } from "../../cross-cutting/product.model/index.ts";
import { projectStages } from "../../cross-cutting/stage.model/index.ts";
import {
  type AgentCatalog,
  type AgentSkills,
  UnknownAgentError,
} from "../../logic/agent-catalog.contract/index.ts";
import {
  type CoordinatorPurpose,
  coordinatorPurposes,
  everyStep,
  type Pipeline,
  PipelineError,
  type Pipelines,
  purposesStartedBy,
  type RunPurpose,
} from "../../logic/pipeline.contract/index.ts";
import { type Runner, RunnerError } from "../../logic/runner.contract/index.ts";
import {
  writeAgentInstructionPointers,
  writeAgentInstructions,
} from "./agent-instructions.ts";

export function parseStages(value: string): number[] | null {
  if (value === "all") return [...projectStages];
  if (value === "none") return [];
  const entries = value.split(",");
  if (
    !entries.every((entry) =>
      projectStages.some((stage) => String(stage) === entry),
    )
  ) {
    return null;
  }
  return [...new Set(entries.map(Number))];
}

/** The pipeline agents and where they read skills. */
export async function projectAgents(
  pipelines: Pipelines,
  runner: Pick<Runner, "defaultAgent">,
  catalog: Pick<AgentCatalog, "agentSkills">,
): Promise<AgentSkills[]> {
  const agents = new Map<string, AgentSkills>();
  for (const name of await pipelines.names()) {
    const pipeline = await pipelines.pipeline(name);
    for (const setup of [pipeline.coordinator, ...everyStep(pipeline)]) {
      const agent = catalog.agentSkills(setup.agent ?? runner.defaultAgent);
      agents.set(agent.name, agent);
    }
  }
  return [...agents.values()];
}

/**
 * The agents of the valid pipelines whose skill folders the agent catalog knows. `check` reports an
 * invalid pipeline, and `run start` refuses an unknown agent, each with its own message.
 */
export async function knownProjectAgents(
  pipelines: Pipelines,
  runner: Pick<Runner, "defaultAgent">,
  catalog: Pick<AgentCatalog, "agentSkills">,
): Promise<AgentSkills[]> {
  const agents = new Map<string, AgentSkills>();
  for (const name of await pipelines.names()) {
    const pipeline = await validPipeline(pipelines, name);
    if (pipeline === null) continue;
    for (const setup of [pipeline.coordinator, ...everyStep(pipeline)]) {
      const agent = knownAgent(catalog, setup.agent ?? runner.defaultAgent);
      if (agent !== null) agents.set(agent.name, agent);
    }
  }
  return [...agents.values()];
}

/**
 * Per purpose, the agents of the valid pipelines that start its mapped skill, each once, as
 * knownProjectAgents finds them: a step's agent for the purposes the step starts, the coordinator's
 * agent for the coordinator's purposes.
 */
export async function agentsByStartedPurpose(
  pipelines: Pipelines,
  runner: Pick<Runner, "defaultAgent">,
  catalog: Pick<AgentCatalog, "agentSkills">,
): Promise<Map<RunPurpose | CoordinatorPurpose, AgentSkills[]>> {
  const agents = new Map<
    RunPurpose | CoordinatorPurpose,
    Map<string, AgentSkills>
  >();
  const startedBy = (
    setup: { agent: string | null },
    purposes: readonly (RunPurpose | CoordinatorPurpose)[],
  ) => {
    const agent = knownAgent(catalog, setup.agent ?? runner.defaultAgent);
    if (agent === null) return;
    for (const purpose of purposes) {
      const known = agents.get(purpose) ?? new Map<string, AgentSkills>();
      known.set(agent.name, agent);
      agents.set(purpose, known);
    }
  };
  for (const name of await pipelines.names()) {
    const pipeline = await validPipeline(pipelines, name);
    if (pipeline === null) continue;
    const fix =
      pipeline.fix === null ? [] : [{ ...pipeline.fix, kind: "fix" as const }];
    for (const step of [...pipeline.steps, ...fix])
      startedBy(step, purposesStartedBy(step));
    startedBy(pipeline.coordinator, coordinatorPurposes);
  }
  return new Map(
    [...agents].map(([purpose, known]) => [purpose, [...known.values()]]),
  );
}

async function validPipeline(
  pipelines: Pipelines,
  name: string,
): Promise<Pipeline | null> {
  try {
    return await pipelines.pipeline(name);
  } catch (error) {
    if (error instanceof PipelineError) return null;
    throw error;
  }
}

function knownAgent(
  catalog: Pick<AgentCatalog, "agentSkills">,
  name: string,
): AgentSkills | null {
  try {
    return catalog.agentSkills(name);
  } catch (error) {
    if (error instanceof UnknownAgentError) return null;
    throw error;
  }
}

/** Writes the managed AGENTS.md block and each installed agent's pointer; returns diagnostics for the user. */
export async function writeProjectInstructions(
  projectDir: string,
  installed: InstalledAgents,
  catalog: Pick<AgentCatalog, "agentSkills">,
): Promise<{ written: string[]; diagnostics: string }> {
  const main = await writeAgentInstructions(projectDir);
  const written = main === null ? [] : [main];
  if ("diagnostic" in installed)
    return { written, diagnostics: installed.diagnostic };
  const pointers = await writeAgentInstructionPointers(
    projectDir,
    installed.agents.map((agent) => catalog.agentSkills(agent)),
  );
  return { written: [...written, ...pointers], diagnostics: "" };
}

/** The agents the runner can start, or why init could not learn them. */
export type InstalledAgents = { agents: string[] } | { diagnostic: string };

/**
 * The canonical names of the agents whose hooks init sets up: the pipelines' agents and the
 * installed ones, each once, in that order.
 */
export function hookAgents(
  pipelineAgents: readonly AgentSkills[],
  installed: InstalledAgents,
  catalog: Pick<AgentCatalog, "agentSkills">,
): string[] {
  const names = pipelineAgents.map(({ name }) => name);
  if ("agents" in installed)
    names.push(
      ...installed.agents.map((agent) => catalog.agentSkills(agent).name),
    );
  return [...new Set(names)];
}

export async function installedAgentsForInit(
  runner: Pick<Runner, "installedAgents">,
): Promise<InstalledAgents> {
  try {
    return { agents: await runner.installedAgents() };
  } catch (error) {
    if (!(error instanceof RunnerError)) throw error;
    return {
      diagnostic: `${cliName} init: skipped agent instruction pointers because installed agents could not be determined. ${error.message} Open the project in a terminal connected to the runner and rerun ${cliName} init.\n`,
    };
  }
}
