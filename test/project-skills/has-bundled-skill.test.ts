import { expect, it } from "vitest";
import { hasBundledSkill } from "../../src/host/project-skills/index.ts";

// The plugin refreshes the bundled skills before it starts one of them as operator.
it.each([
  ["setup", true],
  ["stage", true],
  ["stage-sizing", false],
  ["shape", true],
  ["operator", true],
  ["override", false],
  ["tdd", false],
  ["plugin:shape", false],
])("knows whether %s is a bundled skill", async (skill, bundled) => {
  expect(await hasBundledSkill(skill)).toBe(bundled);
});
