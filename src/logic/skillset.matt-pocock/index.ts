import { cliName } from "../../cross-cutting/product.model/index.ts";
import type { AgentSkills } from "../runner.contract/index.ts";
import {
  type Skillset,
  type SkillsetInstallation,
  stageSkills,
} from "../skillset.contract/index.ts";

const marker = "setup-matt-pocock-skills/SKILL.md";
const pluginMarker = `mattpocock-skills/*/skills/engineering/${marker}`;
const install = "npx skills add mattpocock/skills";

const installerAgent = new Map([
  ["claude", "claude-code"],
  ["codex", "codex"],
  ["antigravity", "antigravity"],
]);

function installation(agent: AgentSkills): SkillsetInstallation {
  const flag = installerAgent.get(agent.name);
  return {
    command: flag === undefined ? install : `${install} --agent ${flag}`,
    projectMarkers: agent.projectFolders.map((folder) => `${folder}/${marker}`),
    userMarkers: [
      ...agent.userFolders.map((folder) => `${folder}/${marker}`),
      ...agent.userPluginRoots.map((root) => `${root}/${pluginMarker}`),
    ],
  };
}

export function createMattPocockSkillset(): Skillset {
  return {
    name: "matt-pocock",
    // A run's agent starts the skills of story, bug, verify and fix itself, so they are skills the
    // model may call; implement is closed to that. cut and the operator purposes keep skills
    // closed to the model: a user starts those, and check warns about cut.
    defaults: {
      ...stageSkills,
      "raw-epic": "grill-me",
      "raw-feature": "grill-me",
      cut: "to-tickets",
      story: "tdd",
      bug: "diagnosing-bugs",
      verify: "code-review",
      fix: "tdd",
      "stage-1": "grill-with-docs",
    },
    files: {
      "docs/agents/issue-tracker.md": [
        "# Work items",
        "",
        `Read and change work items exclusively through \`${cliName}\`, including when the project uses an external tracker.`,
        `Run \`${cliName} --help\` for commands and \`${cliName} status --json\` for the work tree.`,
        `Use \`${cliName} show <id> --json\` to read an item before changing it.`,
        "",
      ].join("\n"),
      "docs/agents/domain.md": [
        "# Domain docs",
        "",
        "This project has a single context. Read the root `GLOSSARY.md` and relevant decisions in `docs/adr/` when present.",
        "Use the glossary's terms in requirements, code and tests. Raise conflicts with recorded decisions alongside the proposed change.",
        "",
      ].join("\n"),
    },
    agentInstructions: [
      "- Read `docs/agents/issue-tracker.md` before reading or changing work items.",
      "- Read `docs/agents/domain.md` before exploring or changing the domain.",
    ].join("\n"),
    installation,
  };
}
