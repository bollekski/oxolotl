import { cp, readdir } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { AgentSkills } from "../../logic/agent-catalog.contract/index.ts";

export { lockedSkills } from "./locked.ts";
export { missingSkills } from "./missing.ts";
export { removeRetiredSkills } from "./retired.ts";

const bundledSkills = fileURLToPath(
  new URL("../../../skills/", import.meta.url),
);

// Both directories are copied verbatim from bollekski/oxolotl-skills at this revision.
const reviewSkillsRevision = "de671a111fd3e5f36d9b58ff1e1f3d8cefb6ac2a";
export const bundledSkillVersions = {
  companion: reviewSkillsRevision,
  "cross-reader": reviewSkillsRevision,
} as const;

export const companionSkillFile = join(bundledSkills, "companion", "SKILL.md");

export async function hasBundledSkill(skill: string): Promise<boolean> {
  const files = await bundledSkillFiles();
  return files.includes(`${skill}${sep}SKILL.md`);
}

/** Refreshes bundled skills in each agent's project folder and returns the destination files. */
export async function installProjectSkills(
  projectDir: string,
  agents: readonly AgentSkills[],
): Promise<string[]> {
  const files = await bundledSkillFiles();
  const installed: string[] = [];
  for (const folder of new Set(
    agents.map(({ projectFolders }) => projectFolders[0]),
  )) {
    await installSkillsIn(join(projectDir, folder));
    installed.push(...files.map((file) => join(folder, file)));
  }
  return installed;
}

async function bundledSkillFiles(): Promise<string[]> {
  try {
    const entries = await readdir(bundledSkills, {
      recursive: true,
      withFileTypes: true,
    });
    const files = entries
      .filter((entry) => entry.isFile())
      .map((entry) =>
        relative(bundledSkills, join(entry.parentPath, entry.name)),
      );
    return files.sort();
  } catch (error) {
    throw new Error(
      `${bundledSkills}: cannot read bundled skills. Reinstall the package and rerun setup.`,
      { cause: error },
    );
  }
}

async function installSkillsIn(destination: string): Promise<void> {
  try {
    await cp(bundledSkills, destination, { recursive: true, force: true });
  } catch (error) {
    throw new Error(
      `${destination}: cannot install project skills. Check the directory and rerun setup.`,
      { cause: error },
    );
  }
}
