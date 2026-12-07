import { describe, expect, it } from "vitest";
import { createBuiltinAgentCatalog } from "../../src/logic/agent-catalog.builtin/index.ts";

const catalog = () => createBuiltinAgentCatalog();

describe("built-in agent catalog", () => {
  it.each([
    ["claude", "claude", ".claude/skills"],
    ["claude-agent-teams", "claude", ".claude/skills"],
    ["codex", "codex", ".agents/skills"],
    ["agy", "antigravity", ".agents/skills"],
    ["antigravity", "antigravity", ".agents/skills"],
  ])(
    "resolves %s to a canonical name and project skills folder",
    (agent, name, folder) => {
      const skills = catalog().agentSkills(agent);
      expect(skills.name).toBe(name);
      expect(skills.projectFolders[0]).toBe(folder);
    },
  );

  it.each([
    ["claude", "/plugin:skill"],
    ["codex", "$plugin:skill"],
  ])("invokes a namespaced skill as %s calls it: %s", (agent, invocation) => {
    expect(catalog().skillInvocation(agent, "plugin:skill")).toBe(invocation);
    expect(catalog().skillInvocation(agent, "/plugin:skill")).toBe(invocation);
  });

  it("reports agents without a known project skills folder", () => {
    expect(() => catalog().agentSkills("unknown")).toThrow(
      'Pipeline agent "unknown" has no known project skills folder.',
    );
  });
});
