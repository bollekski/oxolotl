import { execFileSync, spawnSync } from "node:child_process";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  contextFile,
  editorMarker,
} from "../../src/cross-cutting/product.model/index.ts";
import { writeContextFile } from "../settings-file.ts";
import { homeEnv } from "../user-home.ts";
import { writeExecutable } from "../windows-launcher/index.ts";
import {
  cli,
  gitProject,
  projectBinPath,
  removeProject,
  stubAgentDiscovery,
  writePipeline,
} from "./project.ts";

const judgements = { verify: {}, principles: [] };
const sourceCli = join(import.meta.dirname, "../../src/host/cli/main.ts");

const installedSkills = [
  "oxo-companion",
  "oxo-cross-reader",
  "oxo-operator",
  "oxo-setup",
  "oxo-shape",
  "oxo-stage",
  "oxolotl",
];

let project: string;

beforeEach(async () => {
  project = await gitProject();
  await stubAgentDiscovery(project);
});

afterEach(async () => {
  await removeProject(project);
});

function run(args: string[], token = "", cwd = project) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd,
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: projectBinPath(project),
      GITHUB_TOKEN: token,
      GH_TOKEN: "",
    },
  });
}

function setOrigin(url: string) {
  execFileSync("git", ["remote", "add", "origin", url], { cwd: project });
}

async function config() {
  return JSON.parse(await readFile(join(project, contextFile), "utf8"));
}

async function stubGh(script: string) {
  writeExecutable(join(project, "bin", "gh"), `#!/bin/sh\n${script}\n`);
}

describe("init", () => {
  it("initializes the Git root from a subfolder and makes status usable", async () => {
    const subdir = join(project, "nested");
    await mkdir(subdir);
    const result = run(["init"], "", subdir);
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
    expect(await readFile(join(project, "CLAUDE.md"), "utf8")).toBe(
      "@AGENTS.md\n",
    );
    const instructions = await readFile(join(project, "AGENTS.md"), "utf8");
    for (const pointer of [
      "kind: north-star",
      `Read the rule package files listed in \`rules\` in \`${contextFile}\``,
      "oxolotl",
      "oxo",
      `verify\` in \`${contextFile}`,
    ]) {
      expect(instructions).toContain(pointer);
    }
    expect(await config()).toEqual({
      schemaVersion: 1,
      work: "reqs",
      docs: "docs",
      stages: [],
      ...judgements,
      skills: {},
    });
    expect(await readdir(join(project, ".claude/skills"))).toEqual(
      installedSkills,
    );
    expect(
      await readFile(
        join(project, ".claude/skills/oxo-shape/levels.md"),
        "utf8",
      ),
    ).toBe(
      await readFile(
        new URL("../../skills/oxo-shape/levels.md", import.meta.url),
        "utf8",
      ),
    );
    expect(await readdir(join(project, ".oxolotl/pipelines"))).toEqual([
      "default.json",
    ]);
    expect(await readdir(join(project, ".oxolotl/steps"))).toEqual([
      "build.md",
      "fix.md",
      "verify.md",
    ]);
    expect(run(["status", "--json"]).status).toBe(0);
  });

  it("creates the editor's marker file empty and leaves an existing one as it is", async () => {
    expect(run(["init"]).status).toBe(0);
    expect(await readFile(join(project, editorMarker), "utf8")).toBe("");

    await writeFile(join(project, editorMarker), "/elsewhere\n");
    expect(run(["init"]).status).toBe(0);
    expect(await readFile(join(project, editorMarker), "utf8")).toBe(
      "/elsewhere\n",
    );
  });

  it("sets up the read and activity hooks of claude and the activity hook of codex, and lists the hooks that do not exist", async () => {
    await stubAgentDiscovery(project, ["claude", "codex", "antigravity"]);

    const result = run(["init", "--json"]);

    expect(result.status, result.stderr).toBe(0);
    const output = JSON.parse(result.stdout);
    expect(output.hooks).toEqual([
      { agent: "claude", hook: "read", file: ".claude/settings.json" },
      { agent: "claude", hook: "activity", file: ".claude/settings.json" },
      { agent: "codex", hook: "activity", file: ".codex/hooks.json" },
    ]);
    expect(output.missingHooks).toEqual([
      {
        agent: "codex",
        hook: "read",
        reason: "no read hook exists for this agent yet",
      },
      { agent: "antigravity", hook: "read", reason: "the agent runs no hooks" },
      {
        agent: "antigravity",
        hook: "activity",
        reason: "the agent runs no hooks",
      },
    ]);
    expect(
      JSON.parse(
        await readFile(join(project, ".claude/settings.json"), "utf8"),
      ),
    ).toEqual({
      hooks: {
        PostToolUse: [
          {
            matcher: "Read",
            hooks: [{ type: "command", command: "oxo-read-hook-claude-code" }],
          },
          { hooks: [{ type: "command", command: "oxo-activity-hook" }] },
        ],
      },
    });
    expect(
      JSON.parse(await readFile(join(project, ".codex/hooks.json"), "utf8")),
    ).toEqual({
      hooks: {
        PostToolUse: [
          { hooks: [{ type: "command", command: "oxo-activity-hook" }] },
        ],
      },
    });
    expect(await readdir(project)).not.toContain(".gemini");
  });

  it("names each hook it set up and each missing one in its text output", async () => {
    await stubAgentDiscovery(project, ["codex"]);

    const result = run(["init"]);

    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain(
      "Set up the activity hook of codex in .codex/hooks.json.\n",
    );
    expect(result.stdout).toContain(
      "Missing the read hook of codex: no read hook exists for this agent yet.\n",
    );
  });

  it("reuses existing hook registrations and runs them from a source install without npm bins", async () => {
    await stubAgentDiscovery(project, ["claude", "codex"]);
    expect(run(["init"]).status).toBe(0);
    const env = {
      ...process.env,
      ...homeEnv(project),
      PATH: projectBinPath(project),
    };
    const setup = spawnSync(process.execPath, [sourceCli, "init"], {
      cwd: project,
      encoding: "utf8",
      env,
    });
    expect(setup.status, setup.stderr).toBe(0);

    for (const [file, count] of [
      [".claude/settings.json", 2],
      [".codex/hooks.json", 1],
    ] as const) {
      const settings = JSON.parse(await readFile(join(project, file), "utf8"));
      const groups = settings.hooks.PostToolUse;
      expect(groups).toHaveLength(count);
      const { command } = groups.at(-1).hooks[0];
      const activity = spawnSync(command, {
        shell: true,
        cwd: project,
        // The hook needs a shell with `env`, on Windows the one of Git.
        env:
          process.platform === "win32"
            ? env
            : { ...env, PATH: "/usr/bin:/bin" },
        input: JSON.stringify({
          tool_input: { command: "oxo show 010-ready" },
        }),
        encoding: "utf8",
      });
      expect(activity.status, activity.stderr).toBe(0);
      expect(activity.stderr).toBe("");
    }
  });

  it("keeps the user's settings and hooks and adds no hook twice", async () => {
    const user = {
      model: "opus",
      hooks: {
        PostToolUse: [
          { matcher: "Edit", hooks: [{ type: "command", command: "lint" }] },
          {
            matcher: "Read|Grep",
            hooks: [{ type: "command", command: "oxo-read-hook-claude-code" }],
          },
        ],
        Stop: [{ hooks: [{ type: "command", command: "notify" }] }],
      },
    };
    await mkdir(join(project, ".claude"));
    await writeFile(
      join(project, ".claude/settings.json"),
      JSON.stringify(user),
    );

    expect(run(["init"]).status).toBe(0);
    expect(run(["init"]).status).toBe(0);

    expect(
      JSON.parse(
        await readFile(join(project, ".claude/settings.json"), "utf8"),
      ),
    ).toEqual({
      ...user,
      hooks: {
        ...user.hooks,
        PostToolUse: [
          ...user.hooks.PostToolUse,
          { hooks: [{ type: "command", command: "oxo-activity-hook" }] },
        ],
      },
    });
  });

  it("refuses hook settings it cannot read, naming the file, and leaves them as they are", async () => {
    await mkdir(join(project, ".claude"));
    await writeFile(join(project, ".claude/settings.json"), "{ broken");

    const result = run(["init"]);

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(
      /init: .*\.claude[\\/]settings\.json is no JSON .* Fix the file and run init again\./,
    );
    expect(await readFile(join(project, ".claude/settings.json"), "utf8")).toBe(
      "{ broken",
    );
  });

  it("skips the pointer when the installed agents read AGENTS.md directly", async () => {
    await stubAgentDiscovery(project, ["codex", "antigravity"]);

    const result = run(["init"]);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stderr).toBe("");
    expect(await readdir(project)).not.toContain("CLAUDE.md");
    expect(await readdir(project)).not.toContain("GEMINI.md");
    expect(await readFile(join(project, "AGENTS.md"), "utf8")).toContain(
      "## Project workflow",
    );
  });

  it("reports a runner refusal and completes setup without pointers", async () => {
    await stubAgentDiscovery(project, {
      code: "runtime_unavailable",
      message: "The runner is offline",
    });

    const result = run(["init", "--json"]);
    expect(result.status, result.stderr).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({ file: contextFile });
    expect(result.stderr).toContain("skipped agent instruction pointers");
    expect(result.stderr).toContain("The runner is offline");
    expect(result.stderr).toContain("rerun oxo init");
    expect(await readdir(project)).not.toContain("CLAUDE.md");
    expect(await config()).toMatchObject({ skills: {} });
  });

  it("reports an unavailable runner CLI and completes setup without pointers", async () => {
    await writeFile(
      join(project, "bin", "orca"),
      "#!/bin/sh\necho 'Runner CLI unavailable' >&2\nexit 1\n",
    );

    const result = run(["init"]);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stderr).toContain("skipped agent instruction pointers");
    expect(result.stderr).toContain("Runner CLI unavailable");
    expect(result.stderr).toContain("rerun oxo init");
    expect(await readdir(project)).not.toContain("CLAUDE.md");
  });

  it("installs the stage and pipeline skills with the sizing reference", async () => {
    expect(run(["init"]).status).toBe(0);
    const skillsFolder = join(project, ".claude/skills");
    for (const skill of installedSkills) {
      const source = new URL(`../../skills/${skill}/SKILL.md`, import.meta.url);
      expect(
        await readFile(join(skillsFolder, skill, "SKILL.md"), "utf8"),
      ).toBe(await readFile(source, "utf8"));
    }
    expect(
      await readFile(join(skillsFolder, "oxo-stage", "size-scale.md"), "utf8"),
    ).toBe(
      await readFile(
        new URL("../../skills/oxo-stage/size-scale.md", import.meta.url),
        "utf8",
      ),
    );
  });

  it("refreshes and reports bundled files for each agent and keeps other files", async () => {
    await writePipeline(
      project,
      {
        build: { kind: "build", agent: "claude", brief: "Build" },
        verify: { kind: "verify", agent: "codex", brief: "Verify" },
        fix: { kind: "fix", agent: "claude", brief: "Fix" },
      },
      {
        coordinator: { agent: "agy" },
        steps: [{ step: "build" }, { step: "verify", deps: ["build"] }],
        fix: { step: "fix", rounds: 0 },
        merge: "human",
      },
    );
    const original = { work: "plan/", stages: [4], custom: { keep: true } };
    const source = JSON.stringify(original);
    await writeContextFile(project, source);
    const localSkill = join(project, ".claude/skills/oxolotl");
    await mkdir(localSkill, { recursive: true });
    await writeFile(join(localSkill, "local.md"), "Keep this\n");

    const pipelineFile = join(project, ".oxolotl/pipelines/default.json");
    const pipelineBefore = await readFile(pipelineFile, "utf8");
    const initialized = run(["init"]);
    expect(initialized.status, initialized.stderr).toBe(0);
    const installed = initialized.stdout
      .split("\n")
      .filter((line) => line.startsWith("Installed "));
    expect(installed).toContain(
      "Installed .claude/skills/oxo-shape/levels.md.",
    );
    expect(installed).toContain(
      "Installed .agents/skills/oxo-shape/agents/openai.yaml.",
    );
    expect(installed).toContain(
      "Installed .agents/skills/oxo-stage/size-scale.md.",
    );
    expect(new Set(installed).size).toBe(installed.length);
    expect(await readFile(pipelineFile, "utf8")).toBe(pipelineBefore);
    expect(
      await readFile(join(project, ".oxolotl/steps/build.md"), "utf8"),
    ).toBe("---\nkind: build\nagent: claude\n---\n\nBuild\n");
    expect(await readFile(join(project, contextFile), "utf8")).toBe(source);
    await writeFile(join(localSkill, "SKILL.md"), "Local edits\n");
    expect(await readFile(join(localSkill, "local.md"), "utf8")).toBe(
      "Keep this\n",
    );
    expect(await readdir(join(project, ".agents/skills"))).toEqual(
      installedSkills,
    );
    const repeated = run([
      "init",
      "--tracker",
      "local",
      "--stages",
      "all",
      "--json",
    ]);
    expect(repeated.status, repeated.stderr).toBe(0);
    expect(JSON.parse(repeated.stdout)).toMatchObject({
      file: contextFile,
      installedSkills: [],
      written: [contextFile],
      skillVersions: {
        "oxo-companion": "de671a111fd3e5f36d9b58ff1e1f3d8cefb6ac2a",
        "oxo-cross-reader": "de671a111fd3e5f36d9b58ff1e1f3d8cefb6ac2a",
      },
    });
    expect(await config()).toEqual({
      ...original,
      stages: [1, 2, 3, 4, 5, 6],
    });
    expect(await readFile(join(localSkill, "SKILL.md"), "utf8")).toBe(
      "Local edits\n",
    );
  });

  it("reports a foreign target, then removes only unchanged files it installed", async () => {
    const folder = join(project, ".claude/skills/oxo-operator");
    const target = join(folder, "SKILL.md");
    const notes = join(folder, "personal.md");
    await mkdir(folder, { recursive: true });
    await writeFile(target, "Personal operator\n");
    await writeFile(notes, "My notes\n");
    const refused = run(["init"]);
    expect(refused.status).toBe(1);
    expect(refused.stderr).toContain(".claude/skills/oxo-operator/SKILL.md");
    expect(refused.stderr).toContain("Move or rename");
    expect(refused.stdout).toMatch(/^Wrote \S+\.\n/m);
    expect(await readdir(join(project, ".claude/skills"))).toEqual([
      "oxo-operator",
    ]);
    await rm(target);

    const initialized = run(["init", "--json"]);
    expect(initialized.status, initialized.stderr).toBe(0);
    expect(JSON.parse(initialized.stdout).written).toEqual(
      expect.arrayContaining([
        "AGENTS.md",
        ".oxolotl/plugin.oxo",
        ".oxolotl/installed-skills.json",
        ".claude/skills/oxo-operator/SKILL.md",
      ]),
    );
    await writeFile(target, "Edited operator\n");
    const removed = run(["skills", "remove", "--json"]);
    expect(removed.status, removed.stderr).toBe(0);
    expect(JSON.parse(removed.stdout).removed).toContain(
      ".claude/skills/oxo-operator/guide.md",
    );
    expect(await readFile(target, "utf8")).toBe("Edited operator\n");
    expect(await readFile(notes, "utf8")).toBe("My notes\n");
  });

  it("removes former bundled skills and their stage mappings and keeps the user's own", async () => {
    await writePipeline(
      project,
      {
        build: { kind: "build", agent: "claude", brief: "Build" },
        verify: { kind: "verify", agent: "codex", brief: "Verify" },
      },
      {
        steps: [{ step: "build" }, { step: "verify", deps: ["build"] }],
        merge: "human",
      },
    );
    const formerSkills = new URL("../fixtures/former-skills/", import.meta.url);
    await cp(
      new URL("stage-sizing/", formerSkills),
      join(project, ".claude/skills/stage-sizing"),
      { recursive: true },
    );
    await cp(
      new URL("map-skills/", formerSkills),
      join(project, ".agents/skills/map-skills"),
      { recursive: true },
    );
    for (const skill of ["override", "create-pipeline"])
      await cp(
        new URL(`${skill}/`, formerSkills),
        join(project, ".claude/skills", skill),
        { recursive: true },
      );
    const userFile = join(project, ".claude/skills/stage-sizing/personal.md");
    await writeFile(userFile, "My notes\n");
    const ownSkill = join(project, ".claude/skills/stage-rules");
    await mkdir(ownSkill, { recursive: true });
    await writeFile(join(ownSkill, "SKILL.md"), "My own rules\n");
    const original = { work: "reqs", stages: [2, 3, 6] };
    await writeContextFile(
      project,
      JSON.stringify({
        ...original,
        skills: {
          "stage-2": "stage-sizing",
          "stage-3": "stage-sizing",
          "stage-6": "my-rules",
          story: "tdd",
        },
      }),
    );

    const initialized = run(["init"]);
    expect(initialized.status, initialized.stderr).toBe(0);
    expect(
      initialized.stdout
        .split("\n")
        .filter((line) => line.startsWith("Removed ")),
    ).toEqual([
      "Removed .agents/skills/map-skills/SKILL.md.",
      "Removed .claude/skills/create-pipeline/SKILL.md.",
      "Removed .claude/skills/override/SKILL.md.",
      "Removed .claude/skills/stage-sizing/SKILL.md.",
    ]);
    expect(await readFile(userFile, "utf8")).toBe("My notes\n");
    await expect(
      readFile(join(project, ".claude/skills/stage-sizing/SKILL.md")),
    ).rejects.toMatchObject({ code: "ENOENT" });
    expect(await readFile(join(ownSkill, "SKILL.md"), "utf8")).toBe(
      "My own rules\n",
    );
    expect(await config()).toEqual({
      ...original,
      skills: {
        "stage-3": "stage-sizing",
        "stage-6": "my-rules",
        story: "tdd",
      },
    });
    const repeated = run(["init", "--json"]);
    expect(JSON.parse(repeated.stdout)).toMatchObject({ removedSkills: [] });
  });

  it("records the GitHub tracker and updates only stages without rechecking login", async () => {
    setOrigin("git@github.com:owner/repo.git");
    expect(
      run(["init", "--tracker", "github", "--stages", "1,2,5"], "fixture")
        .status,
    ).toBe(0);
    expect(await config()).toEqual({
      schemaVersion: 1,
      ...judgements,
      skills: {},
      work: { tracker: "github" },
      docs: "docs",
      stages: [1, 2, 5],
    });
    await stubGh("exit 1");
    expect(run(["init", "--stages", "none"]).status).toBe(0);
    expect(await config()).toEqual({
      schemaVersion: 1,
      ...judgements,
      skills: {},
      work: { tracker: "github" },
      docs: "docs",
      stages: [],
    });
  });

  it("accepts a token from the GitHub CLI", async () => {
    setOrigin("https://github.com/owner/repo.git");
    await stubGh(
      '[ "$*" = "auth token --hostname github.com" ] || exit 2\nprintf fixture',
    );
    expect(run(["init", "--tracker", "github"]).status).toBe(0);
  });

  it.each([
    [null, "GitHub remote"],
    ["https://github.com.example.com/owner/repo.git", "GitHub remote"],
    ["https://github.com/owner/repo.git", "gh auth login"],
  ])(
    "rejects an unusable GitHub setup at %s before writing files",
    async (origin, hint) => {
      if (origin !== null) setOrigin(origin);
      await stubGh("exit 1");
      const before = await readdir(project);
      const result = run(["init", "--tracker", "github"]);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(hint);
      expect(await readdir(project)).toEqual(before);
    },
  );

  it.each([
    ["--stages", "8"],
    ["--stages", "1,,2"],
    ["--tracker", "unknown"],
    ["--skillset", "matt-pocock"],
  ])("rejects %s %s before writing files", async (flag, value) => {
    expect(run(["init", flag, value]).status).toBe(2);
    expect(await readdir(project)).toEqual([".git", "bin"]);
  });
});
