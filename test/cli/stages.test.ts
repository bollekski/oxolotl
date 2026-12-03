import { spawnSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { contextFile } from "../../src/cross-cutting/product.model/index.ts";
import { stageSkills } from "../../src/logic/skillset.contract/index.ts";
import { settingsJson, writeContextFile } from "../settings-file.ts";
import { cli, gitProject, removeProject } from "./project.ts";

let dir: string;
beforeEach(async () => {
  dir = await gitProject("stages");
});
afterEach(async () => {
  await removeProject(dir);
});

function run(command: string, ...args: string[]) {
  const result = spawnSync("node", [cli, command, ...args], {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, LC_ALL: "de_DE.UTF-8" },
  });
  if (result.error !== undefined) throw result.error;
  return result;
}

function readJson(command: string) {
  const result = run(command, "--json");
  expect(result.stderr).toBe("");
  expect(result.status).toBe(0);
  return JSON.parse(result.stdout);
}

async function settings(value: object) {
  await writeContextFile(dir, settingsJson({ skills: stageSkills, ...value }));
}

it.each([
  [{ stages: [1, 8] }],
  [{ stages: ["2"] }],
  [{ stages: 2 }],
  [{ stages: null }],
  [{ stages: [1, 1] }],
  [{ stages: undefined }],
])("reports an invalid stage selection in %j", async (value) => {
  await settings(value);
  const result = run("check", "--json");
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stdout).findings).toMatchObject([
    { severity: "error", rule: "invalid-stages", location: contextFile },
  ]);
  expect(run("check").stdout).toContain(`${contextFile}: stages`);
});

it("reports a selected stage without a skill", async () => {
  await settings({ stages: [1, 2], skills: { "stage-1": "stage-brief" } });
  const result = run("check", "--json");
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stdout).findings).toMatchObject([
    {
      severity: "error",
      rule: "stage-without-skill",
      id: contextFile,
      location: contextFile,
    },
  ]);
  expect(run("check").stdout).toContain('"stage-2": "<skill>"');
});

it("reports the reached North Star stage and two open stages", () => {
  const status = run("status");
  expect(status.status).toBe(0);
  expect(status.stdout).toContain("Stufe 1: erreicht");
  expect(status.stdout).toContain("Stufe 2: offen");
  expect(status.stdout).toContain("Stufe 4: offen");
  expect(readJson("status")).toMatchObject({
    schemaVersion: 4,
    proposedStages: null,
    stages: [
      { number: 1, reached: true },
      { number: 2, reached: false },
      { number: 4, reached: false },
    ],
  });
});

it("names the first open stage and selects its configured skill when mapped", async () => {
  expect(readJson("next").stage).toMatchObject({
    number: 2,
    effectiveSkill: { name: "stage-sizing", source: "map" },
  });
  await settings({
    stages: [1, 2, 4],
    skills: { ...stageSkills, "stage-2": "project-sizing" },
  });
  expect(readJson("next")).toMatchObject({
    stage: {
      number: 2,
      effectiveSkill: { name: "project-sizing", source: "map" },
    },
    items: [{ id: "first" }],
  });
  expect(run("next").stdout).toContain("Stufe 2: project-sizing");
});

it("fails loud for a selected stage without a skill and names the key", async () => {
  await settings({ stages: [1, 2], skills: { "stage-1": "stage-brief" } });
  const result = run("next");
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("the selected stage 2 has no skill");
  expect(result.stderr).toContain('"stage-2"');
});

it("leaves unconfigured stages out of the workflow even when size proposes them", async () => {
  await settings({ size: "xs" });
  expect(readJson("status")).toMatchObject({
    stages: [],
    proposedStages: [1, 2, 3, 7],
  });
  expect(readJson("next")).not.toHaveProperty("stage");
  expect(run("status").stdout).not.toContain("Stufe");
  expect(run("next").stdout).not.toContain("Stufe");
});

it("requires the records and project settings of each stage", async () => {
  await mkdir(join(dir, "docs", "adr"), { recursive: true });
  await writeFile(
    join(dir, "docs", "measure.md"),
    '---\r\nkind: "sizing"\r\n---\r\n# Sizing\r\n',
  );
  for (const [file, category] of [
    ["0001-choice", "factory"],
    ["0002-design", "architecture"],
    ["0003-tools", "stack"],
  ]) {
    await writeFile(
      join(dir, "docs", "adr", `${file}.md`),
      `---\ncategory: ${category}\n---\n# Decision\n`,
    );
  }

  const stages = [1, 2, 3, 4, 5, 6, 7];
  await settings({ stages });
  expect(
    readJson("status").stages.map(
      ({ reached }: { reached: boolean }) => reached,
    ),
  ).toEqual([true, false, true, true, false, false, false]);

  await settings({ stages, size: "m", stack: [] });
  expect(
    readJson("status").stages.map(
      ({ reached }: { reached: boolean }) => reached,
    ),
  ).toEqual([true, true, true, true, false, false, false]);

  await settings({
    stages,
    size: "m",
    stack: "ADR-0003",
    principles: ["Keep it simple."],
    verify: { test: "npm test" },
    rules: [],
  });
  expect(
    readJson("status").stages.map(
      ({ reached }: { reached: boolean }) => reached,
    ),
  ).toEqual([true, true, true, true, true, true, true]);
  expect(readJson("next")).not.toHaveProperty("stage");
});
