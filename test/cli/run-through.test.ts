import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { StartedRun } from "../../src/logic/pipeline.contract/index.ts";
import { settingsJson, writeContextFile } from "../settings-file.ts";
import { cli, gitProject, pathWith, removeProject } from "./project.ts";

// One run of a story with review in the local work store: run start with test/fake-orca, then
// builder and verifier do what their briefs say, running each `oxo` command a brief names, and
// run advance decides. The agents are played by the test; the briefs and the CLI are real.
const fakeOrcaDir = join(import.meta.dirname, "../fake-orca");
const story = "010-ready";

let project: string;
let workspaces: string;
let worktree: string;

const git = (cwd: string, ...args: string[]) =>
  execFileSync("git", args, { cwd, encoding: "utf8" }).trim();

function oxo(
  cwd: string,
  args: string[],
  runs: unknown[] = [],
  session: Record<string, string> = {},
) {
  const result = spawnSync("node", [cli, ...args], {
    cwd,
    encoding: "utf8",
    env: {
      ...process.env,
      ...session,
      HOME: workspaces,
      APPDATA: workspaces,
      XDG_CONFIG_HOME: workspaces,
      PATH: pathWith(fakeOrcaDir),
      FAKE_ORCA_LOG: join(project, ".orca-calls.jsonl"),
      FAKE_ORCA_WORKSPACES: workspaces,
      FAKE_ORCA_RUNS: JSON.stringify(runs),
    },
  });
  if (result.status !== 0) {
    throw new Error(
      `oxo ${args.join(" ")} exited ${result.status}: ${result.stderr}`,
    );
  }
  return result.stdout;
}

/** The brief of each task run start created, by task title. */
function briefs(): Map<string, string> {
  const calls = readFileSync(join(project, ".orca-calls.jsonl"), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as { args: string[]; stdin: string | null })
    .filter(({ args }) => args[1] === "task-create");
  return new Map(
    calls.map(({ args, stdin }) => [
      args[args.indexOf("--task-title") + 1] as string,
      stdin ?? "",
    ]),
  );
}

/** The `oxo ...` command in the brief that starts with `start`, as words. */
function commandIn(brief: string, start: string): string[] {
  const command = [...brief.matchAll(/`oxo ([^`]+)`/g)]
    .map((match) => match[1] as string)
    .find((text) => text.startsWith(start));
  if (command === undefined) {
    throw new Error(`The brief names no command "oxo ${start}":\n${brief}`);
  }
  return [...command.matchAll(/"([^"]*)"|(\S+)/g)].map(
    (match) => (match[1] ?? match[2]) as string,
  );
}

/** The words with each placeholder <name> replaced by its value. */
function filled(words: string[], values: Record<string, string>): string[] {
  return words.map((word) =>
    word.replace(/<([^>]+)>/g, (placeholder, name: string) => {
      const value = values[name];
      if (value === undefined) throw new Error(`No value for ${placeholder}`);
      return value;
    }),
  );
}

type Shown = { criteria: { number: number; ticked: boolean }[] };

/** Plays an agent: ticks every criterion as the brief says, then commits. */
function tickEveryCriterion(brief: string, proof: string) {
  const read = commandIn(brief, `show ${story}`);
  const tick = commandIn(brief, `criterion ${story} <n> --evidence`);
  const shown = JSON.parse(oxo(worktree, read)) as Shown;
  for (const { number } of shown.criteria) {
    oxo(worktree, filled(tick, { n: String(number), proof }));
  }
}

function commitAll(message: string) {
  git(worktree, "add", "-A");
  git(worktree, "commit", "--quiet", "-m", message);
}

beforeEach(async () => {
  project = await gitProject("run");
  workspaces = await mkdtemp(join(tmpdir(), "oxolotl-workspaces-"));
  worktree = join(workspaces, `run-${story}`);
  git(project, "symbolic-ref", "HEAD", "refs/heads/main");
  git(project, "config", "user.name", "Test");
  git(project, "config", "user.email", "test@example.com");
  await writeFile(join(project, ".gitignore"), ".orca-calls.jsonl\n");
  await writeContextFile(
    project,
    settingsJson({
      risk: "low",
      hooks: [
        { on: "run.ended", command: "missing-command-for-hook-test" },
        { on: "run.merged", command: "echo merged" },
      ],
    }),
  );
  await mkdir(join(project, ".oxolotl", "pipelines"), { recursive: true });
  await writeFile(
    join(project, ".oxolotl", "pipelines", "default.json"),
    JSON.stringify({
      steps: [{ step: "build" }, { step: "verify", deps: ["build"] }],
      fix: { step: "fix", rounds: 2 },
      merge: "auto",
    }),
  );
  git(project, "add", ".");
  git(project, "commit", "--quiet", "-m", "fixture");
});

afterEach(async () => {
  await removeProject(project);
  await removeProject(workspaces);
});

/** Starts a run of the story and plays its builder and its verifier. */
async function verifiedRun() {
  const {
    runs: [run],
  } = JSON.parse(oxo(project, ["run", "start", story, "--json"])) as {
    runs: StartedRun[];
  };
  if (run === undefined) throw new Error("run start started no run");
  const tasks = briefs();
  const build = tasks.get(`${story} build`) ?? "";
  const verify = tasks.get(`${story} verify`) ?? "";

  tickEveryCriterion(build, "built and tested");
  commitAll("Build");
  oxo(worktree, commandIn(build, `built ${story}`));
  commitAll("Record the build");

  tickEveryCriterion(verify, "checked against the build");
  commitAll("Verify");
  oxo(worktree, commandIn(verify, `verified ${story}`));
  commitAll("Record the verdict");

  const tasksAtRunner = [
    {
      id: run.runId,
      objective: story,
      tasks: [...tasks.keys()].map((title, index) => ({
        id: `task_${index + 1}`,
        title,
        status: "completed",
      })),
    },
  ];
  return { run, tasksAtRunner };
}

describe("a run through oxo in the local work store", () => {
  it("reports early test removals across build commits and excludes the preceding item", async () => {
    await writeContextFile(project, settingsJson({ tests: ["*.test.ts"] }));
    await writeFile(
      join(project, "reqs/other.md"),
      "---\ntype: story\n---\n# Other\n",
    );
    await writeFile(join(project, "other.test.ts"), "original\n");
    await writeFile(join(project, "early.test.ts"), "original\n");
    git(project, "add", ".");
    git(project, "commit", "-qm", "Existing tests");
    const {
      runs: [run],
    } = JSON.parse(
      oxo(project, ["run", "start", "other", story, "--json"]),
    ) as { runs: StartedRun[] };
    if (run === undefined) throw new Error("run start started no run");
    worktree = run.worktree.path;
    const dispatch = (task: string) =>
      oxo(worktree, ["run", "dispatch", run.runId, task], [], {
        ORCA_TERMINAL_HANDLE: run.coordinator.handle,
      });
    dispatch("task_1");
    await writeFile(join(worktree, "other.test.ts"), "changed\n");
    commitAll("Build other");
    dispatch("task_3");
    git(worktree, "rm", "early.test.ts");
    commitAll("Remove existing test");
    dispatch("task_3");
    await writeFile(join(worktree, "implementation.ts"), "export {};\n");
    commitAll("Finish implementation");
    oxo(worktree, ["built", story]);
    commitAll("Record build");
    oxo(
      worktree,
      ["run", "defer", story, "--run", run.runId],
      [
        {
          id: run.runId,
          objective: run.stories.join(" "),
          tasks: run.tasks.map(({ taskId, title }) => ({
            id: taskId,
            title,
            status: "completed",
          })),
        },
      ],
    );
    const report = await readFile(
      join(worktree, `.oxolotl/runs/${story}.md`),
      "utf8",
    );
    expect(report).toContain(
      "### Changed tests\n\n- early.test.ts: removed, 1 lines removed, 0 added\n\n### Tasks",
    );
  }, 30_000);

  it("automatically merges a verified story with merge: auto", async () => {
    const { run, tasksAtRunner } = await verifiedRun();
    const advanced = JSON.parse(
      oxo(
        worktree,
        ["run", "advance", story, "--run", run.runId, "--json"],
        tasksAtRunner,
        { ORCA_TERMINAL_HANDLE: run.coordinator.handle },
      ),
    );
    expect(advanced).toEqual({
      schemaVersion: 1,
      story,
      outcome: "done",
      coach: { outcome: "not-due", trigger: "off" },
      mergeSkill: null,
    });
    const { actions } = JSON.parse(
      oxo(project, ["run", "actions", run.runId, "--json"]),
    );
    expect(actions).toHaveLength(2);
    expect(actions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          event: expect.objectContaining({
            event: "run.ended",
            outcome: "completed",
            merge: "auto",
            item: story,
          }),
        }),
        expect.objectContaining({
          event: expect.objectContaining({
            event: "run.merged",
            commit: git(project, "rev-parse", "HEAD"),
            merge: "auto",
          }),
        }),
      ]),
    );
    const status = JSON.parse(oxo(worktree, ["status", "--json"])) as {
      items: { id: string; delivery: string }[];
    };
    expect(status.items.find((item) => item.id === story)?.delivery).toBe(
      "verified",
    );
    const file = await readFile(join(project, `reqs/${story}.md`), "utf8");
    expect(file).toContain(
      "- [x] First criterion\n  - evidence: checked against the build\n- [x] Second criterion\n  - evidence: checked against the build\n",
    );
    expect(file).toMatch(/\nverified: [0-9a-f]{40} verify\n/);
    const report = await readFile(
      join(worktree, `.oxolotl/runs/${story}.md`),
      "utf8",
    );
    expect(report).toContain("- Ended by: run advance: done");
    expect(report).toContain(
      "- [x] First criterion\n  - evidence: checked against the build",
    );
    expect(git(worktree, "status", "--porcelain")).toBe("");
  }, 30_000);

  it("ends the run for its hooks when the automatic merge conflicts", async () => {
    const { run, tasksAtRunner } = await verifiedRun();
    await writeFile(join(worktree, "feature.txt"), "run\n");
    commitAll("Feature of the run");
    await writeFile(join(project, "feature.txt"), "main\n");
    git(project, "add", "feature.txt");
    git(project, "commit", "-qm", "Feature of main");
    expect(() =>
      oxo(
        worktree,
        ["run", "advance", story, "--run", run.runId, "--json"],
        tasksAtRunner,
        { ORCA_TERMINAL_HANDLE: run.coordinator.handle },
      ),
    ).toThrow("conflicts in feature.txt");
    const { actions } = JSON.parse(
      oxo(project, ["run", "actions", run.runId, "--json"]),
    );
    expect(actions).toMatchObject([
      { event: { event: "run.ended", outcome: "completed", item: story } },
    ]);
  }, 30_000);
});
