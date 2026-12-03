// The installed agents with the models and efforts the runner offers for each: the choices of
// the comboboxes on the page "Pipelines", in the dialog "Start" and in "Compose run".
import { type Runner, RunnerError } from "../../logic/runner.contract/index.ts";
import type { AgentOffers } from "../plugin-worker.contract/index.ts";

/** The installed agents, each with what the runner offers for it; the runner's refusal in words. */
export async function agentOffers(runner: Runner): Promise<AgentOffers> {
  try {
    const installed = await runner.installedAgents();
    return {
      kind: "agents",
      agents: installed.map((agent) => ({
        agent,
        ...choicesOf(runner, agent),
      })),
    };
  } catch (error) {
    if (error instanceof RunnerError)
      return { kind: "error", cause: error.message };
    throw error;
  }
}

function choicesOf(runner: Runner, agent: string) {
  const choices = runner.agentChoices[agent];
  if (choices === undefined)
    throw new Error(
      `agent offers: the runner lists the installed agent ${agent} but offers no models for it; add it to agentChoices in src/logic/runner.orca/index.ts`,
    );
  return choices;
}
