import { glob } from "node:fs/promises";
import { join } from "node:path";
import type { AgentSkills } from "../../logic/agent-catalog.contract/index.ts";

/** A purpose and the skill mapped to it. */
export type MappedSkill = { purpose: string; skill: string };

/**
 * The SKILL.md files of `skill` that `agent` reads, absolute: a bare name in its project and user
 * folders, a namespaced `<plugin>:<skill>` in that plugin under its plugin roots.
 */
export async function* skillFiles(
  projectDir: string,
  homeDir: string,
  skill: string,
  agent: AgentSkills,
): AsyncGenerator<string> {
  for (const [cwd, patterns] of skillFilePatterns(
    projectDir,
    homeDir,
    skill,
    agent,
  )) {
    for await (const path of glob(patterns, { cwd })) yield join(cwd, path);
  }
}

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
