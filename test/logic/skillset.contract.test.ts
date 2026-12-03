import { describe, expect, it } from "vitest";
import { skillPurposes } from "../../src/data/project-settings.contract/index.ts";
import type { AgentSkills } from "../../src/logic/runner.contract/index.ts";
import { createBundledSkillset } from "../../src/logic/skillset.bundled/index.ts";
import type { Skillset } from "../../src/logic/skillset.contract/index.ts";
import { createMattPocockSkillset } from "../../src/logic/skillset.matt-pocock/index.ts";

const adapters: readonly Skillset[] = [
  createBundledSkillset(),
  createMattPocockSkillset(),
];
const agent: AgentSkills = {
  name: "test-agent",
  instructionsFile: null,
  projectFolders: [".test-agent/skills"],
  userFolders: ["user/skills"],
  userPluginRoots: ["user/plugins/*"],
};

describe.each(adapters)("skillset contract for $name", (adapter) => {
  it("offers a non-empty mapping of known purposes to skill names", () => {
    const defaults = Object.entries(adapter.defaults);
    expect(defaults.length).toBeGreaterThan(0);
    for (const [purpose, skill] of defaults) {
      expect(skillPurposes).toContain(purpose);
      expect(skill).toMatch(/^[\w.:-]+$/);
    }
  });

  it("supplies the documents linked from its project instructions", () => {
    const links = Array.from(
      (adapter.agentInstructions ?? "").matchAll(/\x60(docs\/[^\x60]+)\x60/g),
      ([, path]) => path,
    );
    expect(links.sort()).toEqual(Object.keys(adapter.files).sort());
    for (const contents of Object.values(adapter.files)) {
      expect(contents).toMatch(/^# .+\n/);
    }
  });

  it("needs no installation or supplies a command and a marker in the agent's skills folder", () => {
    const install = adapter.installation(agent);
    if (install !== null) {
      expect(install.command.trim()).not.toBe("");
      expect(
        install.projectMarkers.some(
          (marker) =>
            marker.startsWith(`${agent.projectFolders[0]}/`) &&
            marker.endsWith("/SKILL.md"),
        ),
      ).toBe(true);
    }
  });
});
