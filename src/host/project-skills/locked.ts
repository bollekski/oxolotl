import { readFile } from "node:fs/promises";
import type { AgentSkills } from "../../logic/agent-catalog.contract/index.ts";
import { type MappedSkill, skillFiles } from "./skill-files.ts";

/** A purpose mapped to a skill the model may not call. */
type LockedSkill = MappedSkill & {
  /** The SKILL.md that locks it, absolute. */
  skillFile: string;
};

/**
 * The entries of `mapped` whose skill sets `disable-model-invocation: true` in a SKILL.md that one
 * of `agents` reads, in the given order. A skill no folder holds is not locked.
 */
export async function lockedSkills(
  projectDir: string,
  homeDir: string,
  mapped: readonly MappedSkill[],
  agents: readonly AgentSkills[],
): Promise<LockedSkill[]> {
  const locked: LockedSkill[] = [];
  for (const { purpose, skill } of mapped) {
    const skillFile = await lockingFile(projectDir, homeDir, skill, agents);
    if (skillFile !== null) locked.push({ purpose, skill, skillFile });
  }
  return locked;
}

async function lockingFile(
  projectDir: string,
  homeDir: string,
  skill: string,
  agents: readonly AgentSkills[],
): Promise<string | null> {
  for (const agent of agents) {
    for await (const file of skillFiles(projectDir, homeDir, skill, agent)) {
      if (isLocked(await readFile(file, "utf8"))) return file;
    }
  }
  return null;
}

function isLocked(skillFile: string): boolean {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(skillFile)?.[1];
  return (
    frontmatter !== undefined &&
    /^disable-model-invocation:\s*true\s*$/m.test(frontmatter)
  );
}
