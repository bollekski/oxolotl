import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contextFile } from "../../src/cross-cutting/product.model/index.ts";
import { writeContextFile } from "../settings-file.ts";
import { invokeJson } from "./invoke.ts";
import {
  gitProject,
  projectBinPath,
  removeProject,
  stubAgentDiscovery,
} from "./project.ts";

let project: string;

beforeEach(async () => {
  project = await gitProject();
  await stubAgentDiscovery(project);
  vi.stubEnv("PATH", projectBinPath(project));
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await removeProject(project);
});

function json(args: string[], input?: string) {
  return invokeJson(project, args, input);
}

function read(path: string) {
  return readFile(join(project, path), "utf8");
}

describe("skill mappings", () => {
  it.each(["CLAUDE.md", "AGENTS.md"])(
    "keeps existing project rules in %s",
    async (instructions) => {
      await writeFile(join(project, instructions), "# Project rules\n");

      await json(["init"]);

      expect(await read(instructions)).toContain("# Project rules");
      expect(await read("AGENTS.md")).toContain("## Project workflow");
      expect(await read("CLAUDE.md")).toBe(
        instructions === "CLAUDE.md"
          ? "# Project rules\n\n@AGENTS.md\n"
          : "@AGENTS.md\n",
      );
    },
  );

  it("removes the old skillset selection and keeps the project's mappings", async () => {
    const prefix = "# Existing rules\r\n\r\n";
    const suffix = "\r\n\r\n## Agent skills\r\n\r\nAn existing instruction.";
    const projectSettings = {
      schemaVersion: 1,
      work: "reqs",
      stages: [1],
      verify: {},
      principles: [],
      skills: { "stage-1": "another:north-star", story: "another:build" },
      custom: { keep: true },
    };
    await writeFile(
      join(project, "AGENTS.md"),
      `${prefix}<!-- oxo init -->\r\nOutdated instructions\r\n<!-- /oxo init -->${suffix}`,
    );
    await writeContextFile(
      project,
      JSON.stringify({ ...projectSettings, skillset: "matt-pocock" }),
    );

    await json(["init"]);

    expect(JSON.parse(await read(contextFile))).toEqual(projectSettings);
    expect((await json(["next"])).stage).toMatchObject({
      number: 1,
      effectiveSkill: { name: "another:north-star", source: "map" },
    });
    const instructions = await read("AGENTS.md");
    expect(instructions.startsWith(prefix)).toBe(true);
    expect(instructions.endsWith(suffix)).toBe(true);
    expect(instructions.match(/<!-- oxo init -->/g)).toHaveLength(1);
    expect(instructions).not.toContain("Outdated instructions");
  });

  it("merges map entries and reports whether a stored fact overrides the mapping", async () => {
    await json([
      "init",
      "--map",
      "story=tdd",
      "--map",
      "verify=check",
      "--map",
      "review=code-review",
    ]);
    await json(["init", "--map", "story=build"]);
    expect(JSON.parse(await read(contextFile)).skills).toEqual({
      story: "build",
      verify: "check",
      review: "code-review",
    });
    expect(await read(".oxolotl/steps/verify.md")).toMatch(
      /^---\nkind: verify\npurpose: verify\n---\n/,
    );

    await json(["add", "story", "010-one"], "First\n");
    await json(["add", "story", "020-two", "--skill", "implement"], "Second\n");
    expect((await json(["next"])).items).toEqual([
      expect.objectContaining({
        effectiveSkill: { name: "build", source: "map" },
      }),
      expect.objectContaining({
        effectiveSkill: { name: "implement", source: "item" },
      }),
    ]);
    await json(["set", "010-one", "skill", "custom:tdd"]);
    expect(await read("reqs/010-one.md")).toContain("skill: custom:tdd");
    expect(await json(["show", "010-one"])).toMatchObject({
      skill: "custom:tdd",
      effectiveSkill: { name: "custom:tdd", source: "item" },
    });

    await json(["unset", "010-one", "skill"]);
    expect((await json(["show", "010-one"])).effectiveSkill).toEqual({
      name: "build",
      source: "map",
    });
  });

  it("maps a software-design skill that no run starts, without a check finding", async () => {
    await json(["init", "--map", "software-design=codebase-design"]);
    expect(JSON.parse(await read(contextFile)).skills).toEqual({
      "software-design": "codebase-design",
    });
    expect((await json(["check"])).findings).toEqual([]);
  });

  it("shapes a raw epic with the bundled skill until the mapping names one", async () => {
    await json(["init"]);
    await json(["add", "epic", "010-launch"], "Launch\n");
    expect((await json(["show", "010-launch"])).effectiveSkill).toEqual({
      name: "oxo-shape",
      source: "bundled",
    });

    await json(["init", "--map", "raw-epic=grill"]);
    expect((await json(["show", "010-launch"])).effectiveSkill).toEqual({
      name: "grill",
      source: "map",
    });
  });
});
