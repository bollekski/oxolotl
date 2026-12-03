import { glob, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { AgentSkills } from "../../logic/runner.contract/index.ts";

/** A purpose and the skill mapped to it. */
type MappedSkill = { purpose: string; skill: string };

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
    for (const [cwd, patterns] of skillFilePatterns(
      projectDir,
      homeDir,
      skill,
      agent,
    )) {
      for await (const path of glob(patterns, { cwd })) {
        const file = join(cwd, path);
        if (isLocked(await readFile(file, "utf8"))) return file;
      }
    }
  }
  return null;
}

/**
 * Where an agent reads the SKILL.md of `skill`: a bare name in its project and user folders, a
 * namespaced `<plugin>:<skill>` in that plugin under its plugin roots.
 */
function skillFilePatterns(
  projectDir: string,
  homeDir: string,
  skill: string,
  agent: AgentSkills,
): [cwd: string, patterns: string[]][] {
  const name = skill.replace(/^[/$]/, "");
  const separator = name.indexOf(":");
  if (separator !== -1) {
    const plugin = name.slice(0, separator);
    const base = name.slice(separator + 1);
    return [
      [
        homeDir,
        agent.userPluginRoots.map(
          (root) => `${root}/${plugin}/*/skills/**/${base}/SKILL.md`,
        ),
      ],
    ];
  }
  return [
    [projectDir, agent.projectFolders.map((f) => `${f}/${name}/SKILL.md`)],
    [homeDir, agent.userFolders.map((f) => `${f}/${name}/SKILL.md`)],
  ];
}

function isLocked(skillFile: string): boolean {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(skillFile)?.[1];
  return (
    frontmatter !== undefined &&
    /^disable-model-invocation:\s*true\s*$/m.test(frontmatter)
  );
}
