import { RunnerError } from "../runner.contract/index.ts";

// The command line that starts an agent in a herdr-core terminal (docs/herdr-facts.md, "Starting
// an agent"). The core runs with the login PATH only, which may lack the folder of node and of the
// agents, so the command line carries the PATH of the process that starts it.

/** The agents herdr starts for oxolotl, by the agent catalog's canonical names. */
export const startedAgents = ["claude", "codex"] as const;

export type StartedAgent = (typeof startedAgents)[number];

export type AgentCommand = {
  agent: StartedAgent;
  model: string | null;
  effort: string | null;
  /** The first prompt, already in the agent's skill syntax. */
  prompt: string;
};

export function isStartedAgent(name: string): name is StartedAgent {
  return startedAgents.some((agent) => agent === name);
}

/** The argv after `hc run --`. */
export function agentArgv(
  { agent, model, effort, prompt }: AgentCommand,
  path: string | undefined,
): string[] {
  if (path === undefined || path === "") {
    throw new RunnerError(
      "no_path",
      "PATH is not set, so herdr-core cannot find the agent. Run oxo in a terminal whose PATH finds node and the agents.",
    );
  }
  return ["env", `PATH=${path}`, ...agentWords(agent, model, effort), prompt];
}

function agentWords(
  agent: StartedAgent,
  model: string | null,
  effort: string | null,
): string[] {
  if (agent === "claude")
    return [
      "claude",
      ...(model === null ? [] : ["--model", model]),
      ...(effort === null ? [] : ["--effort", effort]),
    ];
  // codex runs its commands outside hc without --no-daemon (`hc --skill`).
  return [
    "codex",
    "--no-daemon",
    ...(model === null ? [] : ["-m", model]),
    ...(effort === null ? [] : ["-c", `model_reasoning_effort="${effort}"`]),
  ];
}
