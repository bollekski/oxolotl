// The installed agents with the models and efforts the agent catalog offers for each: the choices
// of the comboboxes on the page "Pipelines", in the dialog "Start" and in "Compose run".
import {
  type ModelCatalog,
  ModelCatalogError,
  type ModelOffer,
} from "../../logic/agent-catalog.contract/index.ts";
import { type Runner, RunnerError } from "../../logic/runner.contract/index.ts";
import type { AgentOffer, AgentOffers } from "../ui-facade.contract/index.ts";

/** The installed agents, each with what the catalog offers for it; the runner's refusal in words. */
export async function agentOffers(
  runner: Runner,
  agents: ModelCatalog,
): Promise<AgentOffers> {
  try {
    const installed = await runner.installedAgents();
    return {
      kind: "agents",
      agents: await Promise.all(
        installed.map(async (agent) =>
          choicesOf(agent, await agents.modelsFor(agent)),
        ),
      ),
    };
  } catch (error) {
    if (error instanceof RunnerError || error instanceof ModelCatalogError)
      return { kind: "error", cause: error.message };
    throw error;
  }
}

function choicesOf(agent: string, offers: ModelOffer[]): AgentOffer {
  const models = offers.map((model) => model.id);
  const levels = offers.flatMap((model) =>
    model.efforts === null ? [] : [model.efforts],
  );
  const efforts =
    levels.length === 0 && models.length > 0
      ? null
      : [...new Set(levels.flat())];
  if (models.length <= 1) return { agent, models, efforts };
  return {
    agent,
    models,
    efforts,
    effortsByModel: Object.fromEntries(
      offers.map((model) => [model.id, model.efforts]),
    ),
  };
}
