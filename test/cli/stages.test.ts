import { mkdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { contextFile } from "../../src/cross-cutting/product.model/index.ts";
import { settingsJson, writeContextFile } from "../settings-file.ts";
import { invokeCli } from "./invoke.ts";
import { gitProject, removeProject } from "./project.ts";

let dir: string;
beforeEach(async () => {
  vi.stubEnv("LC_ALL", "de_DE.UTF-8");
  dir = await gitProject("stages");
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await removeProject(dir);
});

function run(command: string, ...args: string[]) {
  return invokeCli(dir, [command, ...args]);
}

async function readJson(command: string) {
  const result = await run(command, "--json");
  expect(result.stderr).toBe("");
  expect(result.exitCode).toBe(0);
  return JSON.parse(result.stdout);
}

async function settings(value: object) {
  await writeContextFile(dir, settingsJson(value));
}

it("reports a missing stage selection through check", async () => {
  await settings({ stages: undefined });
  const result = await run("check", "--json");
  expect(result.exitCode).toBe(1);
  expect(JSON.parse(result.stdout).findings).toMatchObject([
    { severity: "error", rule: "invalid-stages", location: contextFile },
  ]);
  expect((await run("check")).stdout).toContain(`${contextFile}: stages`);
});

it("reports the reached North Star stage and two open stages", async () => {
  const status = await run("status");
  expect(status.exitCode).toBe(0);
  expect(status.stdout).toContain("Stufe 1: erledigt");
  expect(status.stdout).toContain("Stufe 2: offen");
  expect(status.stdout).toContain("Stufe 4: offen");
  expect(await readJson("status")).toMatchObject({
    schemaVersion: 4,
    proposedStages: null,
    stages: [
      { number: 1, reached: true },
      { number: 2, reached: false },
      { number: 4, reached: false },
    ],
  });
});

it("runs the bundled stage skill with the stage number and a mapped skill instead", async () => {
  await settings({ stages: [1, 3], skills: { "stage-1": "stage-brief" } });
  expect((await readJson("check")).findings).toEqual([]);
  const bundled = {
    number: 3,
    reached: false,
    effectiveSkill: { name: "oxo-stage", source: "bundled", stage: 3 },
  };
  expect((await readJson("next")).stage).toEqual(bundled);
  expect((await readJson("status")).stages).toContainEqual(bundled);

  await settings({ stages: [1, 3], skills: { "stage-3": "project-factory" } });
  const mapped = {
    number: 3,
    reached: false,
    effectiveSkill: { name: "project-factory", source: "map" },
  };
  expect(await readJson("next")).toMatchObject({
    stage: mapped,
    items: [{ id: "first" }],
  });
  expect((await readJson("status")).stages).toContainEqual(mapped);
  expect((await run("next")).stdout).toContain("Stufe 3: project-factory");
});

it("leaves unconfigured stages out of the workflow even when size proposes them", async () => {
  await settings({ size: "xs" });
  expect(await readJson("status")).toMatchObject({
    stages: [],
    proposedStages: [1, 2, 3, 6],
  });
  expect(await readJson("next")).not.toHaveProperty("stage");
  expect((await run("status")).stdout).not.toContain("Stufe");
  expect((await run("next")).stdout).not.toContain("Stufe");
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

  const stages = [1, 2, 3, 4, 5, 6];
  await settings({ stages });
  expect(
    (await readJson("status")).stages.map(
      ({ reached }: { reached: boolean }) => reached,
    ),
  ).toEqual([true, false, true, true, false, false]);

  await settings({ stages, size: "m", stack: [] });
  expect(
    (await readJson("status")).stages.map(
      ({ reached }: { reached: boolean }) => reached,
    ),
  ).toEqual([true, true, true, true, false, false]);

  await settings({
    stages,
    size: "m",
    stack: "ADR-0003",
    principles: ["Keep it simple."],
    verify: { test: "npm test" },
    rules: [],
  });
  expect(
    (await readJson("status")).stages.map(
      ({ reached }: { reached: boolean }) => reached,
    ),
  ).toEqual([true, true, true, true, true, true]);
  expect(await readJson("next")).not.toHaveProperty("stage");
});

it("finds stage records in the configured documentation folder and a named root North Star", async () => {
  await settings({ docs: "handbuch", stages: [1, 4] });
  await mkdir(join(dir, "handbuch", "technik"), { recursive: true });
  await rename(join(dir, "north-star.md"), join(dir, "produktziel.md"));
  await writeFile(
    join(dir, "handbuch", "technik", "0001-struktur.md"),
    "---\ncategory: architecture\n---\n# Struktur\n",
  );
  expect((await readJson("status")).stages).toMatchObject([
    { number: 1, reached: true },
    { number: 4, reached: true },
  ]);
});

it("reports an invalid standing decision preference through check", async () => {
  await settings({ decisionPreference: "sometimes" });
  const result = await run("check", "--json");
  expect(result.exitCode).toBe(1);
  expect(JSON.parse(result.stdout).findings).toContainEqual(
    expect.objectContaining({
      rule: "invalid-setting",
      location: contextFile,
      message: expect.stringContaining("decisionPreference"),
    }),
  );
  for (const decisionPreference of ["much", "little"]) {
    await settings({ decisionPreference });
    expect((await readJson("check")).findings).toEqual([]);
  }
});
