import { join } from "node:path";
import { cliName } from "../../cross-cutting/product.model/index.ts";
import { bundledSkillsFolder, hasBundledSkill } from "./bundle.ts";

const skill = "oxo-companion";
const skillFile = join(bundledSkillsFolder, skill, "SKILL.md");

/** Send it only with the user's consent: the prompt states that consent to the companion. */
export async function companionPrompt(session: string): Promise<string> {
  if (!(await hasBundledSkill(skill)))
    throw new Error(
      `${skillFile}: companion skill is missing. Reinstall ${cliName} and try again.`,
    );
  return `Read ${JSON.stringify(skillFile)} and apply it with --session ${JSON.stringify(session)} --findings ".companion/findings.md". The user agreed that you may read the watched session and its project records for this watch.`;
}
