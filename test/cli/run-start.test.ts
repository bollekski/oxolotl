import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contextFile } from "../../src/cross-cutting/product.model/index.ts";
import { createRunSettings } from "../../src/host/user-settings.json/index.ts";
import {
  cli,
  gitProject,
  pathWith,
  removeProject,
  writePipeline,
} from "./project.ts";

// Runs the built CLI over a committed copy of test/fixtures/run on the branch main, with
// test/fake-orca first on PATH, which makes real git worktrees below a folder of the test.
const fakeOrcaDir = join(import.meta.dirname, "../fake-orca");

let project: string;
let workspaces: string;
/** Handles of terminals the fake runner reports as closed. */
let closed: string;
/** The runs the fake runner lists. */
let listed: unknown[];
let mail: unknown[];

const gitIn = (folder: string, ...args: string[]) =>
  execFileSync("git", args, { cwd: folder, encoding: "utf8" }).trim();
const git = (...args: string[]) => gitIn(project, ...args);

beforeEach(async () => {
  project = await gitProject("run");
  // With `/` on Windows too, as JSON output and snapshots show it without escapes.
  workspaces = (
    await mkdtemp(join(tmpdir(), "oxolotl-workspaces-"))
  ).replaceAll("\\", "/");
  closed = "";
  listed = [];
  mail = [];
  git("symbolic-ref", "HEAD", "refs/heads/main");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.com");
  await writeFile(
    join(project, "reqs/050-built.md"),
    "---\ntype: story\nbuilt: abc1234\n---\n# Built story\n\n- [x] Met\n",
  );
  await writeFile(join(project, ".gitignore"), ".orca-calls.jsonl\n");
  git("add", ".");
  git("commit", "--quiet", "-m", "fixture");
});
afterEach(async () => {
  await removeProject(project);
  await removeProject(workspaces);
});

function run(args: string[], fail?: string, cwd = project) {
  const result = spawnSync("node", [cli, "run", ...args], {
    cwd,
    encoding: "utf8",
    env: {
      ...process.env,
      HOME: workspaces,
      APPDATA: workspaces,
      XDG_CONFIG_HOME: workspaces,
      PATH: pathWith(fakeOrcaDir),
      ORCA_TERMINAL_HANDLE: "term_worker",
      FAKE_ORCA_LOG: join(project, ".orca-calls.jsonl"),
      FAKE_ORCA_WORKSPACES: workspaces,
      FAKE_ORCA_CLOSED: closed,
      FAKE_ORCA_MAIL: JSON.stringify(mail),
      FAKE_ORCA_RUNS: JSON.stringify(listed),
      ...(fail === undefined ? {} : { FAKE_ORCA_FAIL: fail }),
    },
  });
  return {
    status: result.status,
    stdout: result.stdout.replaceAll(workspaces, "/fake/workspaces"),
    stderr: result.stderr,
  };
}

const calls = (): string[][] =>
  readFileSync(join(project, ".orca-calls.jsonl"), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => (JSON.parse(line) as { args: string[] }).args);

const optionOf = (args: string[], name: string) =>
  args[args.indexOf(`--${name}`) + 1];

const worktree = (item: string) => `${workspaces}/run-${item}`;

/** What the runner lists for run_1: the tasks of the item, all in this status. */
function runListed(item: string, status: string) {
  listed = [
    {
      id: "run_1",
      objective: `${item}: Item`,
      tasks: [{ id: "task_1", status, title: `${item} build` }],
    },
  ];
}

describe("run start", () => {
  async function selectPipeline(name: string) {
    execFileSync("node", [cli, "set", "010-ready", "pipeline", name], {
      cwd: project,
    });
    git("add", ".");
    git("commit", "--quiet", "-m", "Select pipeline");
  }

  it("uses the stored pipeline when no flag is given", async () => {
    await writePipeline(
      project,
      {},
      { steps: [{ step: "build" }], merge: "human" },
      "quick",
    );
    await selectPipeline("quick");
    const result = run(["start", "010-ready", "--json"]);
    expect(result.status, result.stderr).toBe(0);
    expect(JSON.parse(result.stdout).runs[0].pipeline).toBe("quick");
  });

  it("refuses a missing item pipeline before starting", async () => {
    await selectPipeline("missing");
    const result = run(["start", "010-ready"]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('No pipeline "missing"');
  });

  it("requires a choice for mixed pipelines and keeps the selected items unchanged", async () => {
    await writePipeline(
      project,
      {},
      { steps: [{ step: "build" }], merge: "human" },
      "quick",
    );
    await selectPipeline("quick");
    const args = ["start", "010-ready", "020-blocked", "--json"];
    const mixed = run(args);
    expect(mixed.status).toBe(1);
    expect(mixed.stderr).toMatch(/quick, default.*--pipeline/);
    const result = run([...args, "--pipeline", "default"]);
    expect(result.status, result.stderr).toBe(0);
    expect(JSON.parse(result.stdout).runs[0].pipeline).toBe("default");
    const checkout = worktree("010-ready");
    expect(
      await readFile(join(checkout, "reqs/010-ready.md"), "utf8"),
    ).toContain("pipeline: quick");
    expect(
      await readFile(join(checkout, "reqs/020-blocked.md"), "utf8"),
    ).not.toContain("pipeline:");
  });

  it("--json matches the snapshot of schema version 2, runs with story beside stories and tasks[].story", async () => {
    const result = run(["start", "010-ready", "--json"]);
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
    expect(existsSync(join(project, ".git", "oxolotl", "actions"))).toBe(false);
    await expect(result.stdout).toMatchFileSnapshot(
      "__snapshots__/run-start.json",
    );
  });

  it.each([undefined, "special-build", null])(
    "passes build and verify skills to workers in their agent syntax (item skill %s)",
    async (skill) => {
      const noSkills = skill === null;
      const settingsPath = join(project, contextFile);
      const settings = JSON.parse(await readFile(settingsPath, "utf8"));
      await writeFile(
        settingsPath,
        JSON.stringify({
          ...settings,
          language: undefined,
          skills: noSkills
            ? {}
            : { story: "mapped-build", verify: "mapped-verify" },
        }),
      );
      if (skill) {
        const path = join(project, "reqs/010-ready.md");
        const source = await readFile(path, "utf8");
        await writeFile(
          path,
          source.replace("type: story", `type: story\nskill: ${skill}`),
        );
      }
      await writePipeline(
        project,
        {
          build: { kind: "build", agent: "codex", brief: "Build as usual." },
          verify: {
            kind: "verify",
            agent: "claude",
            brief: "Verify as usual.",
          },
          fix: { kind: "fix", agent: "codex", brief: "Fix as usual." },
        },
        {
          coordinator: {},
          steps: [{ step: "build" }, { step: "verify", deps: ["build"] }],
          fix: { step: "fix", rounds: 1 },
          merge: "human",
        },
      );
      git("add", ".");
      git("commit", "--quiet", "-m", "Configure worker skills");

      const result = run(["start", "010-ready", "--json"]);
      expect(result.status, result.stderr).toBe(0);
      const briefs = readFileSync(join(project, ".orca-calls.jsonl"), "utf8")
        .trimEnd()
        .split("\n")
        .map(
          (line) =>
            JSON.parse(line) as { args: string[]; stdin: string | null },
        )
        .filter(({ args }) => args[1] === "task-create")
        .map(({ stdin }) => stdin);
      expect(briefs).toEqual([
        expect.stringMatching(
          noSkills
            ? /^Build as usual\./
            : new RegExp(`^\\$${skill ?? "mapped-build"}\n\n`),
        ),
        expect.stringMatching(
          noSkills ? /^Verify as usual\./ : /^\/mapped-verify\n\n/,
        ),
      ]);
    },
  );

  it("starts the run in a new worktree, commits review there and binds the coordinator", () => {
    const main = git("rev-parse", "main");
    expect(run(["start", "010-ready"]).stdout).toBe(
      "started 010-ready: run_1 in /fake/workspaces/run-010-ready\n  task_1 010-ready build\n  task_2 010-ready verify\n  coordinator term_2\n",
    );
    const commands = calls();
    const create = commands.find(
      (args) => args[1] === "create" && args[0] === "worktree",
    );
    expect(optionOf(create ?? [], "base-branch")).toBe("main");
    const there = worktree("010-ready");
    expect(gitIn(there, "log", "-1", "--format=%s")).toBe(
      "Require review of 010-ready",
    );
    expect(gitIn(there, "show", "HEAD:reqs/010-ready.md")).toContain(
      "review: required",
    );
    expect(git("rev-parse", "main")).toBe(main);
    expect(git("status", "--porcelain")).toBe("");

    const launches = commands.filter((args) => args[0] === "agent");
    expect(launches).toHaveLength(1);
    expect(commands.slice(-2).map((args) => args.slice(0, 2))).toEqual([
      ["agent", "launch"],
      ["orchestration", "run-use"],
    ]);
    expect(optionOf(launches[0] ?? [], "worktree")).toBe(
      `path:${worktree("010-ready")}`,
    );
  });

  it("takes several ids and creates a task per item and step, deps as task ids", () => {
    const result = run(["start", "010-ready", "020-blocked", "--json"]);
    expect(result.stderr).toBe("");
    expect(JSON.parse(result.stdout).runs[0].stories).toEqual([
      "010-ready",
      "020-blocked",
    ]);
    const tasks = calls().filter((args) => args[1] === "task-create");
    expect(tasks.map((args) => optionOf(args, "task-title"))).toEqual([
      "010-ready build",
      "010-ready verify",
      "020-blocked build",
      "020-blocked verify",
    ]);
    expect(optionOf(tasks[2] ?? [], "deps")).toBe('["task_2"]');
    const objective = calls().find((args) => args[1] === "run-create");
    expect(optionOf(objective ?? [], "objective")).toMatch(
      /^010-ready 020-blocked: /,
    );
  });

  it("--step build plans the build step alone and writes no review", () => {
    const main = git("rev-parse", "main");
    const result = run(["start", "010-ready", "--step", "build", "--json"]);
    expect(result.stderr).toBe("");
    expect(
      JSON.parse(result.stdout).runs[0].tasks.map(
        (task: { step: string }) => task.step,
      ),
    ).toEqual(["build"]);
    expect(gitIn(worktree("010-ready"), "rev-parse", "HEAD")).toBe(main);
  });

  it("--step verify plans the verify step alone on a built item and requires its review", () => {
    const result = run(["start", "050-built", "--step", "verify", "--json"]);
    expect(result.stderr).toBe("");
    expect(JSON.parse(result.stdout)).toMatchObject({
      schemaVersion: 2,
      runs: [
        {
          story: "050-built",
          stories: ["050-built"],
          tasks: [{ step: "verify", title: "050-built verify" }],
        },
      ],
    });
    expect(
      gitIn(worktree("050-built"), "show", "HEAD:reqs/050-built.md"),
    ).toContain("review: required");
  });

  it("exits 1 for an item without a build step that is not built", () => {
    const result = run(["start", "010-ready", "--step", "verify"]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("010-ready is not built");
  });

  it("exits 2 for a step the pipeline does not have and calls no runner", () => {
    const result = run(["start", "010-ready", "--step", "lint"]);
    expect(result.status).toBe(2);
    expect(() => calls()).toThrow();
  });

  it("--model and --effort override a step's setup for this run, visible in the coordinator's brief", () => {
    const result = run([
      "start",
      "010-ready",
      "--model",
      "verify=small-model",
      "--effort",
      "verify=low",
    ]);
    expect(result.stderr).toBe("");
    const launch = readFileSync(join(project, ".orca-calls.jsonl"), "utf8")
      .trimEnd()
      .split("\n")
      .map(
        (line) => JSON.parse(line) as { args: string[]; stdin: string | null },
      )
      .find(({ args }) => args[0] === "agent");
    expect(JSON.stringify(launch)).toContain("small-model");
  });

  it("exits 2 for --model without a step name and calls no runner", () => {
    const result = run(["start", "010-ready", "--model", "small-model"]);
    expect(result.status).toBe(2);
    expect(() => calls()).toThrow();
  });

  it("exits 1 for --parallel with --no-worktree and calls no runner", () => {
    const result = run(["start", "010-ready", "--parallel", "--no-worktree"]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("need a worktree of their own");
    expect(() => calls()).toThrow();
  });

  it.each([
    [[], "main"],
    [["--worktree"], "run/010-ready"],
  ] as const)(
    "uses the project preference unless overridden by %j",
    async (flags, branch) => {
      const settings = createRunSettings({
        platform: process.platform,
        home: workspaces,
        env: { APPDATA: workspaces, XDG_CONFIG_HOME: workspaces },
      });
      const dir = git("rev-parse", "--show-toplevel");
      await settings.saveWorktree(dir, false);
      const result = run(["start", "010-ready", ...flags, "--json"]);
      expect(result.stderr).toBe("");
      expect(JSON.parse(result.stdout).runs[0].worktree.branch).toBe(branch);
      expect(await settings.worktree(dir)).toBe(false);
    },
  );

  it("refuses both worktree flags at once", () => {
    const result = run(["start", "010-ready", "--worktree", "--no-worktree"]);
    expect(result.status).toBe(2);
    expect(() => calls()).toThrow();
  });

  it("--no-worktree works in the checkout and commits review: required on its branch", () => {
    const result = run(["start", "010-ready", "--no-worktree", "--json"]);
    expect(result.stderr).toBe("");
    expect(JSON.parse(result.stdout).runs[0].worktree).toEqual({
      path: git("rev-parse", "--show-toplevel"),
      branch: "main",
    });
    expect(git("log", "-1", "--format=%s")).toBe("Require review of 010-ready");
    expect(calls().filter((args) => args[0] === "worktree")).toEqual([]);
  });

  it("--no-worktree refuses a second run while one works in the checkout", () => {
    run(["start", "010-ready", "--no-worktree"]);
    runListed("010-ready", "ready");
    const second = run([
      "start",
      "050-built",
      "--step",
      "verify",
      "--no-worktree",
    ]);
    expect(second.status).toBe(1);
    expect(second.stderr).toMatch(
      /The run run_1 still works in .* without a worktree/,
    );
  });

  it("exits 1 for a story outside the frontier, names why and calls no runner", () => {
    const result = run(["start", "020-blocked"]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      "020-blocked is not in the frontier: it is blocked by 010-ready",
    );
    expect(() => calls()).toThrow();
  });

  it("exits 1 and names Orca's error code", () => {
    const result = run(
      ["start", "010-ready"],
      "orchestration task-create=run_not_found",
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("run_not_found");
  });
});

describe("run merge", () => {
  /** A started run whose builder committed a file in the worktree. */
  async function builtRun(content = "from the run\n") {
    run(["start", "010-ready"]);
    const there = worktree("010-ready");
    await writeFile(join(there, "feature.txt"), content);
    gitIn(there, "add", "feature.txt");
    gitIn(there, "commit", "--quiet", "-m", "build");
    runListed("010-ready", "completed");
  }

  it("--json merges the finished run's branch into the branch it started from", async () => {
    await builtRun();
    const there = worktree("010-ready");
    listed = [
      {
        id: "run_1",
        objective: "010-ready: Item",
        tasks: [
          {
            id: "task_1",
            status: "dispatched",
            assignee: "term_worker",
            title: "010-ready build",
          },
        ],
      },
    ];
    expect(
      run(
        ["point", "010-ready", "action", "Check layout", "Narrow view"],
        undefined,
        there,
      ).status,
    ).toBe(0);
    runListed("010-ready", "completed");
    expect(
      run(["finish", "010-ready", "run_1", "tasks_completed"], undefined, there)
        .status,
    ).toBe(0);
    const result = run(["merge", "run_1", "--json"]);
    expect(
      await readFile(join(project, ".oxolotl/runs/010-ready.md"), "utf8"),
    ).toContain("- action (build): Check layout — Narrow view");
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      runId: "run_1",
      branch: "run/010-ready",
      base: "main",
      outcome: "merged",
      commit: git("rev-parse", "main"),
      coach: { outcome: "not-due", trigger: "off" },
    });
    expect(await readFile(join(project, "feature.txt"), "utf8")).toBe(
      "from the run\n",
    );
  });

  it("exits 1 on a conflict, names the files and leaves the branch as it was", async () => {
    await builtRun();
    await writeFile(join(project, "feature.txt"), "from main\n");
    git("add", "feature.txt");
    git("commit", "--quiet", "-m", "main");
    const main = git("rev-parse", "main");
    const result = run(["merge", "run_1"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toBe(
      "run/010-ready conflicts with main, which is unchanged. Merge it by hand and resolve these files:\n  - feature.txt\n",
    );
    expect(git("rev-parse", "main")).toBe(main);
    expect(git("status", "--porcelain")).toBe("");
  });

  it("exits 1 while a task of the run still works and says what to do", async () => {
    await builtRun();
    runListed("010-ready", "ready");
    const result = run(["merge", "run_1"]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      'The run run_1 still works on "010-ready build". Wait',
    );
    closed = "term_2";
    expect(run(["merge", "run_1"]).status).toBe(0);
  });

  it("exits 1 for a run it holds no record of", () => {
    const result = run(["merge", "run_9"]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("no record of the run run_9");
  });
});

describe("run command hooks", () => {
  async function configure(folder: string, hooks: unknown) {
    const file = join(folder, contextFile);
    await writeFile(
      file,
      JSON.stringify({
        ...JSON.parse(await readFile(file, "utf8")),
        schemaVersion: 1,
        hooks,
      }),
    );
  }
  async function personal(hooks: unknown) {
    const dir = join(
      workspaces,
      process.platform === "darwin" ? "Library/Application Support" : "",
      "oxolotl",
    );
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "settings.json"), JSON.stringify({ hooks }));
  }
  function actions() {
    const result = run(["actions", "run_1", "--json"]);
    expect(result.status, result.stderr).toBe(0);
    return JSON.parse(result.stdout).actions;
  }
  const story = "010-ready";
  const there = () => worktree(story);
  const command = 'node -e "process.stdin.pipe(process.stdout)"';
  function checked(args: string[], cwd = there()) {
    const result = run(args, undefined, cwd);
    expect(result.status, result.stderr).toBe(0);
  }
  it("reports every question only when the coordinator has a user.needed hook", async () => {
    await personal([
      { on: "user.needed", command: `${command} >> questions.jsonl` },
    ]);
    checked(["start", story], project);
    expect(readFileSync(join(project, ".orca-calls.jsonl"), "utf8")).toContain(
      "run needs-user run_1 010-ready",
    );
    await personal([]);
    const question = "Which base?";
    for (const _ of [1, 2]) checked(["needs-user", "run_1", story, question]);
    await vi.waitFor(
      async () => {
        const lines = (await readFile(join(there(), "questions.jsonl"), "utf8"))
          .trim()
          .split("\n");
        expect(lines).toHaveLength(2);
        for (const line of lines)
          expect(JSON.parse(line)).toMatchObject({
            event: "user.needed",
            item: story,
            question,
          });
      },
      { timeout: 3000 },
    );
  });
  it("preserves consumed worker news when the hook cannot read task titles", async () => {
    await personal([{ on: "step.ended", command: "echo hook" }]);
    checked(["start", story], project);
    mail = [
      {
        id: "msg_1",
        type: "worker_done",
        from: "term_worker",
        subject: "Result",
        body: "Details",
        payload: { taskId: "task_1", dispatchId: "d_1", outcome: "succeeded" },
      },
    ];
    const unavailable = run(
      ["wait", "run_1", "--json"],
      "orchestration task-list=run_not_found",
      there(),
    );
    expect(unavailable.status, unavailable.stderr).toBe(0);
    expect(JSON.parse(unavailable.stdout).events).toMatchObject([
      { kind: "finished", taskId: "task_1", result: "Details" },
    ]);
    expect(unavailable.stderr).toContain(
      "Cannot report step.ended for run run_1",
    );
  });
  it("reports each task once, including custom steps and fix rounds, from dispatch and worker news", async () => {
    await personal(
      ["step.started", "step.ended"].map((on) => ({
        on,
        command: "echo hook",
      })),
    );
    checked(["start", story], project);
    expect(
      readFileSync(join(project, ".orca-calls.jsonl"), "utf8"),
    ).not.toContain("run needs-user");
    const tasks = ["inspect", "fix-1", "inspect-1"].map((step, index) => ({
      id: `task_${index}`,
      status: "completed",
      title: `${story} ${step}`,
    }));
    listed = [{ id: "run_1", objective: "010-ready: Item", tasks }];
    for (const task of tasks) checked(["dispatch", "run_1", task.id]);
    mail = tasks.map(({ id }, index) => ({
      id: `msg_${index}`,
      type: "worker_done",
      from: "term_worker",
      subject: "Result",
      body: "Details",
      payload: {
        taskId: id,
        dispatchId: `d_${index}`,
        outcome: index === 0 ? "failed" : "succeeded",
      },
    }));
    checked(["wait", "run_1"]);
    const saved = actions();
    expect(saved).toHaveLength(6);
    for (const [step, outcome] of [
      ["inspect", "failed"],
      ["fix-1", "completed"],
      ["inspect-1", "completed"],
    ]) {
      expect(saved).toContainEqual(
        expect.objectContaining({
          event: expect.objectContaining({
            event: "step.started",
            item: story,
            step,
          }),
        }),
      );
      expect(saved).toContainEqual(
        expect.objectContaining({
          event: expect.objectContaining({
            event: "step.ended",
            item: story,
            step,
            outcome,
          }),
        }),
      );
    }
  }, 15000);
  it("reports a feature once when its last open story is delivered", async () => {
    await personal([{ on: "feature.completed", command: "echo hook" }]);
    await mkdir(join(project, "reqs/group"));
    await writeFile(
      join(project, "reqs/group.md"),
      "---\ntype: feature\n---\n# Group\n",
    );
    const stories = ["group/one", "group/two"];
    async function writeStory(id: string, built: string) {
      await writeFile(
        join(project, `reqs/${id}.md`),
        `---\ntype: story\n${built}---\n# Item\n\n- [x] Met\n`,
      );
    }
    for (const id of stories) await writeStory(id, "");
    git("add", "reqs");
    git("commit", "-qm", "group");
    checked(["start", ...stories, "--no-worktree", "--step", "build"], project);
    for (const id of stories) {
      await writeStory(id, "built: abc1234\n");
      runListed(id, "completed");
      const finish = ["finish", id, "run_1", "tasks_completed"];
      checked(finish, project);
      checked(finish, project);
      if (id === "group/one") expect(actions()).toEqual([]);
    }
    expect(actions()).toMatchObject([
      { event: { event: "feature.completed", feature: "group" } },
    ]);
  }, 15000);
  it("starts the merge hook in the original checkout with the merged commit", async () => {
    await personal([{ on: "run.merged", command: `${command} > merged.json` }]);
    checked(["start", story], project);
    runListed(story, "completed");
    checked(["merge", "run_1"], project);
    await vi.waitFor(
      async () =>
        expect(
          JSON.parse(await readFile(join(project, "merged.json"), "utf8")),
        ).toMatchObject({
          event: "run.merged",
          commit: git("rev-parse", "HEAD"),
        }),
      { timeout: 3000 },
    );
  });
  it.each(["stopped", "deferred", "completed"])(
    "ends once with %s and keeps the original commands of both files",
    async (outcome) => {
      await configure(project, [
        { on: "run.started", command: `${command} > start.json` },
        { on: "item.ended", command: `${command} >> items.jsonl` },
      ]);
      await personal([
        {
          on: "run.ended",
          command: "node -e \"console.error('failure');process.exit(19)\"",
        },
      ]);
      const started = run(["start", story, "020-blocked"]);
      expect(started.status, started.stderr).toBe(0);
      const startCommit = gitIn(there(), "rev-parse", "HEAD");
      await configure(project, []);
      await personal([
        { on: "run.ended", command: "echo changed" },
        { on: "item.ended", command: "echo added" },
      ]);
      await configure(there(), [{ on: "unknown" }]);
      function finish(id: string, args: string[]) {
        runListed(id, "completed");
        const result = run(args, undefined, there());
        expect(result.status, result.stderr).toBe(0);
      }
      const last = outcome === "completed" ? "020-blocked" : story;
      if (outcome === "completed") {
        finish(story, ["finish", story, "run_1", "tasks_completed"]);
        expect(actions()).toHaveLength(2);
      }
      const args =
        outcome === "deferred"
          ? ["defer", last, "--run", "run_1"]
          : [
              "finish",
              last,
              "run_1",
              outcome === "completed" ? "tasks_completed" : "stopped",
            ];
      finish(last, args);
      finish(last, args);
      const place = {
        run: "run_1",
        branch: gitIn(there(), "branch", "--show-current"),
        base: "main",
        merge: "human",
      };
      const end = {
        ...place,
        item: last,
        commit: gitIn(there(), "rev-parse", "HEAD"),
        report: `.oxolotl/runs/${last}.md`,
        outcome,
      };
      await vi.waitFor(
        () => {
          const saved = actions();
          expect(saved).toHaveLength(outcome === "completed" ? 4 : 3);
          expect(saved).toContainEqual(
            expect.objectContaining({
              event: { ...end, event: "run.ended" },
              status: "failed",
              exitCode: 19,
              output: expect.stringContaining("failure"),
            }),
          );
          expect(
            saved.every(
              (action: { status: string }) => action.status !== "running",
            ),
          ).toBe(true);
        },
        { timeout: 3000 },
      );
      expect(
        JSON.parse(await readFile(join(there(), "start.json"), "utf8")),
      ).toEqual({ ...place, event: "run.started", commit: startCommit });
      const lines = (await readFile(join(there(), "items.jsonl"), "utf8"))
        .trim()
        .split("\n");
      expect(lines).toHaveLength(outcome === "completed" ? 2 : 1);
      expect(lines.map((line) => JSON.parse(line))).toContainEqual({
        ...end,
        event: "item.ended",
      });
    },
    15000,
  );
  const heldCommand = `node -e "const fs=require('fs');const timer=setInterval(()=>{if(fs.existsSync('release')){fs.appendFileSync('order','A');clearInterval(timer);process.exit(0)}},25);setTimeout(()=>process.exit(1),20000)"`;

  // Through node, as the shells of the platforms quote and end lines differently.
  const appendCommand = (text: string) =>
    `node -e "require('fs').appendFileSync('order','${text}')"`;
  const refusingCommand = `node -e "require('fs').appendFileSync('order','B');process.stderr.write('refusal');process.exit(19)"`;

  function pending(seconds?: number) {
    const timeout = seconds === undefined ? [] : ["--timeout", String(seconds)];
    const answer = run(
      ["wait-hooks", "run_1", ...timeout, "--json"],
      undefined,
      there(),
    );
    expect(answer.status, answer.stderr).toBe(0);
    return JSON.parse(answer.stdout).pending;
  }

  it("keeps the dispatch closed across separate wait calls and orders project and personal hooks even after a failure", async () => {
    await configure(project, [
      { on: "run.started", command: heldCommand, wait: true, timeout: 900 },
      {
        on: "run.started",
        command: refusingCommand,
        wait: true,
      },
    ]);
    await personal([
      { on: "run.started", command: appendCommand("C"), wait: true },
    ]);
    checked(["start", story], project);
    expect(readFileSync(join(project, ".orca-calls.jsonl"), "utf8")).toContain(
      "run wait-hooks run_1",
    );
    try {
      expect(pending(1)).toBe(true);
      expect(pending(1)).toBe(true);
      expect(actions()).toMatchObject([{ status: "running" }]);
      const refused = run(["dispatch", "run_1", "task_1"], undefined, there());
      expect(refused.status).not.toBe(0);
      expect(refused.stderr).toContain("run wait-hooks");
      expect(calls().flat()).not.toContain("worker-start");
    } finally {
      await writeFile(join(there(), "release"), "");
    }
    expect(pending(8)).toBe(false);
    expect(await readFile(join(there(), "order"), "utf8")).toBe("ABC");
    expect(actions()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          status: "failed",
          exitCode: 19,
          output: "refusal",
        }),
      ]),
    );
    checked(["dispatch", "run_1", "task_1"]);
    expect(calls().flat()).toContain("worker-start");
  }, 15000);

  it("releases the run at the hook's timeout and keeps the outcome while the command completes", async () => {
    await configure(project, [
      { on: "run.started", command: heldCommand, wait: true, timeout: 1 },
    ]);
    checked(["start", story], project);
    try {
      expect(pending(8)).toBe(false);
      expect(actions()).toMatchObject([{ status: "wait_exceeded" }]);
      expect(existsSync(join(there(), "order"))).toBe(false);
      checked(["dispatch", "run_1", "task_1"]);
    } finally {
      await writeFile(join(there(), "release"), "");
    }
    await vi.waitFor(
      async () =>
        expect(await readFile(join(there(), "order"), "utf8")).toBe("A"),
      { timeout: 3000 },
    );
    expect(actions()).toMatchObject([{ status: "wait_exceeded" }]);
  }, 15000);

  function agentPrompt(agent: string) {
    return calls()
      .filter(
        (args) => args[0] === "agent" && optionOf(args, "agent") === agent,
      )
      .map((args) => optionOf(args, "prompt"))[0];
  }

  function reportArgs(prompt: string) {
    const result = /`oxo run hook-result run_1 ([^ `]+)`/.exec(prompt);
    expect(result).not.toBeNull();
    return ["hook-result", "run_1", result?.[1] as string];
  }

  it("launches a waiting hook in the run checkout, with its setup, skill, event and result command", async () => {
    await configure(project, [
      {
        on: "run.started",
        agent: "codex",
        model: "test-model",
        effort: "high",
        prompt: "/tools:publish release",
        wait: true,
      },
      { on: "run.started", command: appendCommand("next"), wait: true },
    ]);
    checked(["start", story], project);
    await vi.waitFor(() => expect(agentPrompt("codex")).toBeDefined(), {
      timeout: 3000,
    });
    const launch = calls().find(
      (args) => args[0] === "agent" && optionOf(args, "agent") === "codex",
    );
    expect(launch).toEqual(
      expect.arrayContaining([
        "--surface",
        "terminal",
        "--model",
        "test-model",
        "--effort",
        "high",
      ]),
    );
    const launchedIn = optionOf(launch as string[], "worktree") as string;
    expect(launchedIn).toMatch(/^path:/);
    // Windows names one folder in several spellings.
    expect(realpathSync.native(launchedIn.slice("path:".length))).toBe(
      realpathSync.native(there()),
    );
    const prompt = agentPrompt("codex");
    expect(prompt?.split("\n\n")[0]).toBe("$tools:publish release");
    expect(
      JSON.parse(
        prompt?.split("\n\n")[1]?.slice("Run event:\n".length) as string,
      ),
    ).toEqual({
      event: "run.started",
      run: "run_1",
      branch: `run/${story}`,
      base: "main",
      merge: "human",
      commit: gitIn(there(), "rev-parse", "HEAD"),
    });
    expect(
      run(["dispatch", "run_1", "task_1"], undefined, there()).stderr,
    ).toContain("waiting hooks");
    expect(existsSync(join(there(), "order"))).toBe(false);
    checked(reportArgs(agentPrompt("codex") as string));
    expect(pending(5)).toBe(false);
    expect(await readFile(join(there(), "order"), "utf8")).toBe("next");
    expect(actions()).toMatchObject([
      {
        action: { agent: "codex", prompt: "/tools:publish release" },
        status: "succeeded",
      },
      { action: { command: appendCommand("next") }, status: "succeeded" },
    ]);
    checked(["dispatch", "run_1", "task_1"]);
  }, 10000);

  it.each([
    { wait: false, status: "running" },
    { wait: true, timeout: 1, status: "wait_exceeded" },
  ])(
    "lets the run dispatch with an unfinished agent hook in state $status",
    async ({ status, ...waiting }) => {
      await configure(project, [
        { on: "run.started", agent: "agy", prompt: "$publish", ...waiting },
      ]);
      checked(["start", story], project);
      expect(pending(5)).toBe(false);
      checked(["dispatch", "run_1", "task_1"]);
      await vi.waitFor(() => expect(agentPrompt("antigravity")).toBeDefined(), {
        timeout: 3000,
      });
      expect(agentPrompt("antigravity")).toMatch(/^\/publish\n/);
      expect(actions()).toMatchObject([{ status }]);
      checked([
        ...reportArgs(agentPrompt("antigravity") as string),
        "--result",
        "could not publish",
      ]);
      expect(actions()).toMatchObject([
        status === "running"
          ? { status: "failed", exitCode: null, output: "could not publish" }
          : { status: "wait_exceeded" },
      ]);
    },
    10000,
  );

  it("records a host launch refusal alongside the completed run", async () => {
    await configure(project, [
      { on: "run.ended", agent: "codex", prompt: "Publish", wait: true },
    ]);
    checked(["start", story], project);
    runListed(story, "completed");
    const ended = run(
      ["finish", story, "run_1", "tasks_completed"],
      "agent launch=agent_not_found",
      there(),
    );
    expect(ended.status, ended.stderr).toBe(0);
    expect(pending(5)).toBe(false);
    expect(actions()).toMatchObject([
      {
        event: { event: "run.ended", outcome: "completed" },
        action: { agent: "codex", prompt: "Publish" },
        status: "failed",
        exitCode: null,
        output: expect.stringContaining("agent launch"),
      },
    ]);
  });

  it("keeps waiting for the report while the host cannot say whether the session is open", async () => {
    await configure(project, [
      { on: "run.started", agent: "codex", prompt: "Publish", wait: true },
    ]);
    const started = run(["start", story], "terminal show=runtime_unavailable");
    expect(started.status, started.stderr).toBe(0);
    await vi.waitFor(
      () =>
        expect(
          calls().filter((args) => args[1] === "show").length,
        ).toBeGreaterThan(1),
      { timeout: 8000 },
    );
    expect(actions()).toMatchObject([{ status: "running" }]);
    checked(reportArgs(agentPrompt("codex") as string));
    expect(pending(5)).toBe(false);
    expect(actions()).toMatchObject([{ status: "succeeded" }]);
  }, 15000);

  it.each([
    { timeout: 10 },
    { wait: false, timeout: 10 },
    { wait: "true" },
    { wait: true, timeout: 0 },
    { wait: true, timeout: -1 },
    { wait: true, timeout: 1.5 },
    { wait: true, timeout: "10" },
  ])(
    "rejects invalid wait settings %j before creating a run",
    async (fields) => {
      await configure(project, [
        { on: "run.started", command: "echo hook", ...fields },
      ]);
      const result = run(["start", story]);
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain("invalid hooks");
      expect(result.stderr).toContain(
        "timeout: positive whole seconds, with wait: true",
      );
      expect(existsSync(there())).toBe(false);
    },
  );

  it("returns before a command that needs a later file and saves its result", async () => {
    const wait = `node -e "const fs=require('fs');setInterval(()=>{if(fs.existsSync('release'))process.exit(0)},25);setTimeout(()=>process.exit(1),10000)"`;
    await configure(project, [{ on: "run.started", command: wait }]);
    const started = run(["start", story]);
    expect(started.status, started.stderr).toBe(0);
    expect(actions()).toMatchObject([
      { status: "running", action: { command: wait } },
    ]);
    expect(
      readFileSync(join(project, ".orca-calls.jsonl"), "utf8"),
    ).not.toContain("run wait-hooks");
    checked(["dispatch", "run_1", "task_1"]);
    await writeFile(join(there(), "release"), "");
    await vi.waitFor(
      () => expect(actions()).toMatchObject([{ status: "succeeded" }]),
      { timeout: 3000 },
    );
  });
  it.each(["project", "user"])(
    "refuses invalid %s hooks before creating a run",
    async (source) => {
      if (source === "project")
        await configure(project, [{ on: "unknown", command: "echo" }]);
      else await personal([{ on: "run.started" }]);
      const result = run(["start", story]);
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain(
        source === "project" ? "oxolotl.json" : "settings.json",
      );
      expect(result.stderr).toContain("run.started | item.ended | run.ended");
      expect(result.stderr).toContain("command");
      expect(existsSync(there())).toBe(false);
      if (source === "project") {
        const check = spawnSync("node", [cli, "check", "--json"], {
          cwd: project,
          encoding: "utf8",
        });
        expect(check.status).toBe(1);
        expect(JSON.parse(check.stdout).findings).toContainEqual(
          expect.objectContaining({
            rule: "invalid-setting",
            message: expect.stringMatching(/hooks.*run.started.*command/),
            location: contextFile,
          }),
        );
      }
    },
  );
});
