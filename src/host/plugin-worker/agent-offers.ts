// The installed agents with the models and efforts the agent catalog offers for each: the choices
// of the comboboxes on the page "Pipelines", in the dialog "Start" and in "Compose run".
import type { AgentCatalog } from "../../logic/agent-catalog.contract/index.ts";
import { type Runner, RunnerError } from "../../logic/runner.contract/index.ts";
import type { AgentOffers } from "../plugin-worker.contract/index.ts";

/** The installed agents, each with what the catalog offers for it; the runner's refusal in words. */
export async function agentOffers(
  runner: Runner,
  agents: Pick<AgentCatalog, "agentChoices">,
): Promise<AgentOffers> {
  try {
    const installed = await runner.installedAgents();
    return {
      kind: "agents",
      agents: installed.map((agent) => ({
        agent,
        ...choicesOf(agents, agent),
      })),
    };
  } catch (error) {
    if (error instanceof RunnerError)
      return { kind: "error", cause: error.message };
    throw error;
  }
}

function choicesOf(agents: Pick<AgentCatalog, "agentChoices">, agent: string) {
  const choices = agents.agentChoices[agent];
  if (choices === undefined)
    throw new Error(
      `agent offers: the runner lists the installed agent ${agent} but the agent catalog offers no models for it; add it to agentChoices in src/logic/agent-catalog.builtin/index.ts`,
    );
  return choices;
}
