import type { AgentSkills } from "../../logic/agent-catalog.contract/index.ts";
import { type MappedSkill, skillFiles } from "./skill-files.ts";

/** A mapped skill one agent that may start it cannot find. */
type MissingSkill = MappedSkill & { agent: string };

/** A mapped skill and the agents that start it. */
type StartedSkill = MappedSkill & { agents: readonly AgentSkills[] };

/**
 * Each entry of `started` and each of its agents that finds no SKILL.md of its skill, in the given
 * order: the agent's run would start a skill it does not have.
 */
export async function missingSkills(
  projectDir: string,
  homeDir: string,
  started: readonly StartedSkill[],
): Promise<MissingSkill[]> {
  const missing: MissingSkill[] = [];
  for (const { purpose, skill, agents } of started) {
    for (const agent of agents) {
      if (!(await hasSkill(projectDir, homeDir, skill, agent)))
        missing.push({ purpose, skill, agent: agent.name });
    }
  }
  return missing;
}

async function hasSkill(
  projectDir: string,
  homeDir: string,
  skill: string,
  agent: AgentSkills,
): Promise<boolean> {
  for await (const _ of skillFiles(projectDir, homeDir, skill, agent))
    return true;
  return false;
}
