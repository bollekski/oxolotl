import { createHash } from "node:crypto";
import { readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import type { AgentSkills } from "../../logic/agent-catalog.contract/index.ts";

/**
 * Each skill an earlier init installed that the bundle no longer holds, with the SHA-256 of every
 * released version of its SKILL.md. A SKILL.md with another hash is the user's own skill.
 */
const retiredSkills: Readonly<Record<string, readonly string[]>> = {
  "create-pipeline": [
    "59c6765b05c397d98223c6a4c69a451a640f5ae205618567f578c02e8098e06f",
  ],
  override: [
    "a61ca2f41d69ebacd61816d1de236ba1d5c9b1add5f3831b3769c402f6bf1b4a",
  ],
  "map-skills": [
    "117ad6d072af10651bdd25aa40492ecdfec05aef69241356432c75b512a622d8",
    "eb699945b997a51b562a874c5f2b368fd9d5b8aec2c7d961b4489c295e3d0c8e",
  ],
  "stage-architecture": [
    "f5e4be3ca29dc19ba61f72a1b7bbb878f2c48e52ded135b1db511bade4cf6935",
  ],
  "stage-factory": [
    "d977d20cd3c194662c8e15f22c2b6771bfc231d0cf13653ccc9d3063b3263eda",
  ],
  "stage-north-star": [
    "aef69b9dd25f034be3bc29813c42ea58a52cdb418b3db40317a97f97a2d200a1",
  ],
  "stage-principles": [
    "a789d69cccd3049dc5f3296f1fbc33496bcb6e7b186670c0da5fbc144b67932a",
  ],
  "stage-rules": [
    "efe4c9a30571d8bad143c2a6de7148333136843681448388709436153f78d37b",
  ],
  "stage-sizing": [
    "121a8961347ce69ac10500b1af3806d6e02ae4d70e94b990925bae0898a55d31",
  ],
  "stage-stack": [
    "6b5aaaa6f96cdebf0f2f4586969a9458b0eacac395289c263a5ab54704f1a302",
  ],
};

/**
 * Removes the copies of retired bundled skills from each agent's project folder and returns the
 * removed skill folders, relative to the project.
 */
export async function removeRetiredSkills(
  projectDir: string,
  agents: readonly AgentSkills[],
): Promise<string[]> {
  const removed: string[] = [];
  for (const folder of new Set(
    agents.map(({ projectFolders }) => projectFolders[0]),
  )) {
    for (const [skill, versions] of Object.entries(retiredSkills)) {
      const skillFolder = join(folder, skill);
      const content = await skillFileOf(join(projectDir, skillFolder));
      if (content === null || !versions.includes(sha256(content))) continue;
      await rm(join(projectDir, skillFolder), { recursive: true });
      removed.push(skillFolder);
    }
  }
  return removed;
}

async function skillFileOf(skillFolder: string): Promise<string | null> {
  try {
    return await readFile(join(skillFolder, "SKILL.md"), "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT")
      return null;
    throw new Error(
      `${skillFolder}: cannot read SKILL.md. Check the folder's permissions and rerun setup.`,
      { cause: error },
    );
  }
}

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}
