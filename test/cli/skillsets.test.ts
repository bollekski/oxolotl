import { spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { contextFile } from "../../src/cross-cutting/product.model/index.ts";
import {
  cli,
  gitProject,
  projectBinPath,
  removeProject,
  stubAgentDiscovery,
  writePipeline,
} from "./project.ts";

let project: string;

beforeEach(async () => {
  project = await gitProject();
  await mkdir(join(project, "home"));
  await stubAgentDiscovery(project);
});

afterEach(async () => {
  await removeProject(project);
});

function run(args: string[], input?: string) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd: project,
    encoding: "utf8",
    env: {
      ...process.env,
      HOME: join(project, "home"),
      PATH: projectBinPath(project),
    },
    input,
  });
}

function json(args: string[], input?: string) {
  const result = run([...args, "--json"], input);
  expect(result.status, result.stderr).toBe(0);
  return JSON.parse(result.stdout);
}

function read(path: string) {
  return readFile(join(project, path), "utf8");
}

describe("skillsets", () => {
  it.each(["CLAUDE.md", "AGENTS.md"])(
    "sets up the project once and retains existing text in %s",
    async (instructions) => {
      await writeFile(join(project, instructions), "# Project rules\n");
      const initialized = run(["init", "--skillset", "matt-pocock"]);
      expect(initialized.status, initialized.stderr).toBe(0);
      expect(initialized.stderr).toContain(
        "npx skills add mattpocock/skills --agent claude-code",
      );
      expect(await read("docs/agents/issue-tracker.md")).toContain("oxo");
      expect(await read("docs/agents/domain.md")).toContain("GLOSSARY.md");
      const written = await read("AGENTS.md");
      expect(written).toContain("## Project workflow");
      expect(written).toContain("docs/agents/domain.md");
      expect(await read(instructions)).toContain("# Project rules");
      const claude = await read("CLAUDE.md");
      expect(claude).toBe(
        instructions === "CLAUDE.md"
          ? "# Project rules\n\n@AGENTS.md\n"
          : "@AGENTS.md\n",
      );
      expect(JSON.parse(await read(contextFile))).toMatchObject({
        skillset: "matt-pocock",
        skills: {
          story: "tdd",
          fix: "tdd",
          cut: "to-tickets",
          verify: "code-review",
          "stage-1": "grill-with-docs",
          "stage-2": "stage-sizing",
          "stage-3": "stage-factory",
          "stage-4": "stage-architecture",
          "stage-5": "stage-stack",
          "stage-6": "stage-principles",
          "stage-7": "stage-rules",
        },
      });

      const installed = join(
        project,
        ".claude/skills/setup-matt-pocock-skills",
      );
      await mkdir(installed, { recursive: true });
      await writeFile(join(installed, "SKILL.md"), "# Installed\n");
      const repeated = run(["init", "--skillset", "matt-pocock"]);
      expect(repeated.status, repeated.stderr).toBe(0);
      expect(repeated.stderr).toBe("");
      expect(await read("AGENTS.md")).toBe(written);
      expect(await read("CLAUDE.md")).toBe(claude);
    },
  );

  it("replaces only the managed block when the skillset changes", async () => {
    const prefix = "# Existing rules\r\n\r\n";
    const suffix = "\r\n\r\n## Agent skills\r\n\r\nAn existing instruction.";
    await writeFile(
      join(project, "AGENTS.md"),
      `${prefix}<!-- oxo init -->\r\nOutdated instructions\r\n<!-- /oxo init -->${suffix}`,
    );

    const external = run(["init", "--skillset", "matt-pocock"]);
    expect(external.status, external.stderr).toBe(0);
    expect(await read("AGENTS.md")).toContain("docs/agents/issue-tracker.md");

    const bundled = run(["init", "--skillset", "oxolotl"]);
    expect(bundled.status, bundled.stderr).toBe(0);
    const instructions = await read("AGENTS.md");
    expect(instructions.startsWith(prefix)).toBe(true);
    expect(instructions.endsWith(suffix)).toBe(true);
    expect(instructions.match(/<!-- oxo init -->/g)).toHaveLength(1);
    expect(instructions).not.toContain("Outdated instructions");
    expect(instructions).not.toContain("docs/agents/issue-tracker.md");
  });

  it("finds user skills and plugins for agents named by aliases in the pipeline", async () => {
    await writePipeline(
      project,
      {
        build: { kind: "build", agent: "claude-agent-teams", brief: "Build" },
        verify: { kind: "verify", agent: "codex", brief: "Verify" },
        fix: { kind: "fix", agent: "claude-agent-teams", brief: "Fix" },
      },
      {
        coordinator: { agent: "agy" },
        steps: [{ step: "build" }, { step: "verify", deps: ["build"] }],
        fix: { step: "fix", rounds: 0 },
        merge: "human",
      },
    );

    const missing = run(["init", "--skillset", "matt-pocock"]);
    expect(missing.status, missing.stderr).toBe(0);
    expect(missing.stderr).toContain("--agent claude-code");
    expect(missing.stderr).toContain("--agent codex");
    expect(missing.stderr).toContain("--agent antigravity");

    for (const folder of [
      ".claude/plugins/cache/marketplace/mattpocock-skills/1.0/skills/engineering",
      ".codex/plugins/cache/marketplace/mattpocock-skills/1.0/skills/engineering",
      ".gemini/config/skills",
    ]) {
      const installed = join(
        project,
        "home",
        folder,
        "setup-matt-pocock-skills",
      );
      await mkdir(installed, { recursive: true });
      await writeFile(join(installed, "SKILL.md"), "# Installed\n");
    }

    const installed = run(["init"]);
    expect(installed.status, installed.stderr).toBe(0);
    expect(installed.stderr).toBe("");
  });

  it("merges map entries and reports whether a stored fact overrides the mapping", async () => {
    json(["init", "--map", "story=tdd", "--map", "verify=check"]);
    json(["init", "--map", "story=build"]);
    expect(JSON.parse(await read(contextFile)).skills).toMatchObject({
      story: "build",
      verify: "check",
    });

    json(["add", "story", "010-one"], "First\n");
    json(["add", "story", "020-two", "--skill", "implement"], "Second\n");
    expect(json(["next"]).items).toEqual([
      expect.objectContaining({
        effectiveSkill: { name: "build", source: "map" },
      }),
      expect.objectContaining({
        effectiveSkill: { name: "implement", source: "item" },
      }),
    ]);
    json(["set", "010-one", "skill", "custom:tdd"]);
    expect(await read("reqs/010-one.md")).toContain("skill: custom:tdd");
    expect(json(["show", "010-one"])).toMatchObject({
      skill: "custom:tdd",
      effectiveSkill: { name: "custom:tdd", source: "item" },
    });

    json(["unset", "010-one", "skill"]);
    expect(json(["show", "010-one"]).effectiveSkill).toEqual({
      name: "build",
      source: "map",
    });
  });
});
