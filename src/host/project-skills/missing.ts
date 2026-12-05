import type { AgentSkills } from "../../logic/runner.contract/index.ts";
import { type MappedSkill, skillFiles } from "./skill-files.ts";

/** A mapped skill one agent that may start it cannot find. */
type MissingSkill = MappedSkill & { agent: string };

/**
 * Each entry of `mapped` and each of `agents` that finds no SKILL.md of its skill, in the given
 * order: the agent's run would start a skill it does not have.
 */
export async function missingSkills(
  projectDir: string,
  homeDir: string,
  mapped: readonly MappedSkill[],
  agents: readonly AgentSkills[],
): Promise<MissingSkill[]> {
  const missing: MissingSkill[] = [];
  for (const { purpose, skill } of mapped) {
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
