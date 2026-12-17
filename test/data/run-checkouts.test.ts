import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type HookEvent,
  RunCheckoutError,
} from "../../src/data/run-checkouts.contract/index.ts";
import {
  actionsOf,
  createGitRunCheckouts,
  createRunHooks,
} from "../../src/data/run-checkouts.git/index.ts";
import { gitProject, removeProject } from "../cli/project.ts";

// Works on a fresh git repository on the branch main, with one committed file.
let dir: string;
let worktrees: string;
const gitIn = (folder: string, ...args: string[]) =>
  execFileSync("git", args, { cwd: folder, encoding: "utf8" }).trim();
const git = (...args: string[]) => gitIn(dir, ...args);
const checkouts = (folder = dir) =>
  createGitRunCheckouts({ projectDir: folder });

async function commit(folder: string, file: string, content: string) {
  await writeFile(join(folder, file), content);
  gitIn(folder, "add", file);
  gitIn(folder, "commit", "--quiet", "-m", `write ${file}`);
}

/** A worktree on a branch of its own, like the one of a run. */
function runWorktree(): string {
  const path = join(worktrees, "run");
  git("worktree", "add", "--quiet", "-b", "run/a", path);
  return path;
}

beforeEach(async () => {
  dir = await gitProject();
  worktrees = await mkdtemp(join(tmpdir(), "oxolotl-worktrees-"));
  git("symbolic-ref", "HEAD", "refs/heads/main");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.com");
  await commit(dir, "a.txt", "one\n");
});
afterEach(async () => {
  await removeProject(dir);
  await removeProject(worktrees);
});

describe("the current checkout", () => {
  it("names its root folder and branch", async () => {
    expect(await checkouts().current()).toEqual({
      path: git("rev-parse", "--show-toplevel"),
      branch: "main",
    });
  });

  it("refuses a detached HEAD and says what to do", async () => {
    git("checkout", "--quiet", "--detach");
    await expect(checkouts().current()).rejects.toThrow(
      /detached HEAD\)\. Check out a branch/,
    );
  });
});

describe("uncommitted", () => {
  it("names the changed and the untracked files among those asked", async () => {
    await commit(dir, "b.txt", "kept\n");
    await writeFile(join(dir, "a.txt"), "two\n");
    await writeFile(join(dir, "new file.txt"), "new\n");
    expect(
      (
        await checkouts().uncommitted(["a.txt", "b.txt", "new file.txt"])
      ).sort(),
    ).toEqual(["a.txt", "new file.txt"]);
  });

  it("names the changed, deleted and new files inside an asked folder and nothing outside it", async () => {
    await mkdir(join(dir, "reqs"));
    await commit(dir, "reqs/a.md", "a");
    await commit(dir, "reqs/b.md", "b");
    await writeFile(join(dir, "reqs/a.md"), "changed");
    await rm(join(dir, "reqs/b.md"));
    await mkdir(join(dir, "reqs/new"));
    await writeFile(join(dir, "reqs/new/d.md"), "d");
    await writeFile(join(dir, "e.ts"), "e");
    expect((await checkouts().uncommitted(["reqs"])).sort()).toEqual([
      "reqs/a.md",
      "reqs/b.md",
      "reqs/new/d.md",
    ]);
  });

  it("throws RunCheckoutError outside a repository", async () => {
    const outside = await mkdtemp(join(tmpdir(), "oxolotl-outside-"));
    try {
      await expect(checkouts(outside).uncommitted(["reqs"])).rejects.toThrow(
        RunCheckoutError,
      );
    } finally {
      await rm(outside, { recursive: true, force: true });
    }
  });
});

describe("fileChanges", () => {
  it("names the changes to files matching a glob, with removed and added lines, ordered by path", async () => {
    await mkdir(join(dir, "test/unit"), { recursive: true });
    await writeFile(join(dir, "test/unit/kept.test.ts"), "a\nb\nc\n");
    await writeFile(join(dir, "test/gone.test.ts"), "x\ny\n");
    await writeFile(join(dir, "src.ts"), "one\n");
    git("add", ".");
    git("commit", "--quiet", "-m", "before");
    const before = git("rev-parse", "HEAD");
    await writeFile(join(dir, "test/unit/kept.test.ts"), "a\nB\n");
    await rm(join(dir, "test/gone.test.ts"));
    await writeFile(join(dir, "test/new.test.ts"), "n\n");
    await writeFile(join(dir, "src.ts"), "two\n");
    git("add", "-A");
    git("commit", "--quiet", "-m", "after");
    expect(await checkouts().fileChanges(before, "HEAD", ["test/**"])).toEqual([
      { file: "test/gone.test.ts", change: "removed", removed: 2, added: 0 },
      { file: "test/new.test.ts", change: "added", removed: 0, added: 1 },
      {
        file: "test/unit/kept.test.ts",
        change: "changed",
        removed: 2,
        added: 1,
      },
    ]);
  });

  it("keeps a single star within one folder and names nothing without a glob", async () => {
    await mkdir(join(dir, "test/unit"), { recursive: true });
    await writeFile(join(dir, "test/unit/deep.test.ts"), "a\n");
    await writeFile(join(dir, "test/top.test.ts"), "a\n");
    git("add", ".");
    git("commit", "--quiet", "-m", "tests");
    const files = async (globs: string[]) =>
      (await checkouts().fileChanges("HEAD^", "HEAD", globs)).map(
        ({ file }) => file,
      );
    expect(await files(["test/*.test.ts"])).toEqual(["test/top.test.ts"]);
    expect(await files([])).toEqual([]);
  });

  it("throws RunCheckoutError for a commit the repository does not hold", async () => {
    await expect(
      checkouts().fileChanges("0000000", "HEAD", ["test/**"]),
    ).rejects.toThrow(RunCheckoutError);
  });
});

describe("commit", () => {
  it("commits the named files alone", async () => {
    await writeFile(join(dir, "a.txt"), "two\n");
    await writeFile(join(dir, "b.txt"), "new\n");
    await writeFile(join(dir, "other.txt"), "staged\n");
    git("add", "other.txt");
    await checkouts().commit(dir, ["a.txt", "b.txt"], "Require review");
    expect(git("show", "--name-only", "--format=%s", "HEAD")).toBe(
      "Require review\n\na.txt\nb.txt",
    );
    expect(git("diff", "--cached", "--name-only")).toBe("other.txt");
  });

  it("adds no commit for unchanged files", async () => {
    await checkouts().commit(dir, ["a.txt"], "Nothing");
    expect(git("rev-list", "--count", "HEAD")).toBe("1");
  });
});

describe("run records", () => {
  const inWorktree = {
    runId: "run_1",
    checkout: "/repo with space",
    coordinator: "term_1",
    branches: { run: "run/release-1/010-a", base: "main" },
    canaryTasks: [
      {
        taskId: "task_1",
        step: "build",
        since: "2026-12-07",
        version: "candidate" as const,
      },
    ],
    setups: {
      coordinator: { agent: "codex", model: "m-1", effort: null },
      steps: { build: { agent: null, model: "opus", effort: "high" } },
    },
    start: {
      runner: "runner-a",
      items: ["010-ready", "020-next"],
      pipeline: "default",
      started: "2026-12-17T09:00:00.000Z",
    },
  };
  const inCheckout = {
    runId: "run_2",
    checkout: "/repo",
    coordinator: "term_2",
    branches: null,
    canaryTasks: [],
    setups: { coordinator: null, steps: {} },
  };

  it("holds none at first", async () => {
    expect(await checkouts().records()).toEqual([]);
    expect(await checkouts().recordOf("run_1")).toBeNull();
  });

  it("are read from every worktree of the clone and never committed", async () => {
    const worktree = runWorktree();
    await checkouts().record(inWorktree);
    await checkouts().record(inCheckout);
    expect(await checkouts(worktree).records()).toEqual([
      inWorktree,
      inCheckout,
    ]);
    expect(await checkouts(worktree).recordOf("run_2")).toEqual(inCheckout);
    expect(git("status", "--porcelain")).toBe("");
  });

  it("keep the canary tasks a fix round adds, after those of the start", async () => {
    await checkouts().record(inWorktree);
    const fix = {
      taskId: "task_2",
      step: "fix",
      since: "2026-12-06",
      version: "live" as const,
    };
    await checkouts().recordCanaryTasks("run_1", [fix]);
    expect((await checkouts().recordOf("run_1"))?.canaryTasks).toEqual([
      ...inWorktree.canaryTasks,
      fix,
    ]);
  });

  it("refuse canary tasks of a run this clone holds no record of", async () => {
    await expect(
      checkouts().recordCanaryTasks("run_9", [
        { taskId: "task_1", step: "fix", since: "2026-12-06", version: "live" },
      ]),
    ).rejects.toThrow(/no record of the run run_9/);
    expect(await checkouts().records()).toEqual([]);
  });

  it("read a record from before setups were kept as one without setups", async () => {
    git("config", "oxolotl-run.run_4.checkout", "/repo");
    git("config", "oxolotl-run.run_4.coordinator", "term_4");
    expect((await checkouts().recordOf("run_4"))?.setups).toEqual({
      coordinator: null,
      steps: {},
    });
  });

  it("refuse setups that are no setups and say how to remove the record", async () => {
    git("config", "oxolotl-run.run_5.checkout", "/repo");
    git("config", "oxolotl-run.run_5.coordinator", "term_5");
    git(
      "config",
      "oxolotl-run.run_5.setups",
      '{"coordinator":null,"steps":{"build":{"agent":1}}}',
    );
    await expect(checkouts().records()).rejects.toThrow(
      /run_5 holds setups.*--remove-section oxolotl-run\.run_5/,
    );
  });

  it("refuses an incomplete record and says how to remove it", async () => {
    git("config", "oxolotl-run.run_3.checkout", "/repo");
    await expect(checkouts().records()).rejects.toThrow(
      /run_3.*lacks coordinator.*--remove-section oxolotl-run\.run_3/,
    );
  });
});

describe("merge", () => {
  it("merges the run's branch into the base, from the run's worktree too", async () => {
    const worktree = runWorktree();
    await commit(worktree, "b.txt", "from the run\n");
    await commit(dir, "c.txt", "from main\n");
    const merged = await checkouts(worktree).merge("main", "run/a");
    expect(merged).toEqual({
      outcome: "merged",
      commit: git("rev-parse", "main"),
    });
    expect(await readFile(join(dir, "b.txt"), "utf8")).toBe("from the run\n");
  });

  it("reports the files of a conflict and leaves the base as it was", async () => {
    const worktree = runWorktree();
    await commit(worktree, "a.txt", "from the run\n");
    await commit(dir, "a.txt", "from main\n");
    await writeFile(join(dir, "pending.txt"), "not committed\n");
    const before = git("rev-parse", "main");
    const status = git("status", "--porcelain");
    expect(await checkouts().merge("main", "run/a")).toEqual({
      outcome: "conflict",
      files: ["a.txt"],
    });
    expect(git("rev-parse", "main")).toBe(before);
    expect(git("status", "--porcelain")).toBe(status);
  });

  it("refuses to overwrite uncommitted changes of the base's checkout", async () => {
    const worktree = runWorktree();
    await commit(worktree, "a.txt", "from the run\n");
    await writeFile(join(dir, "a.txt"), "not committed\n");
    await expect(checkouts().merge("main", "run/a")).rejects.toThrow(
      RunCheckoutError,
    );
    expect(await readFile(join(dir, "a.txt"), "utf8")).toBe("not committed\n");
  });

  it("leaves a merge the user has in progress alone", async () => {
    const worktree = runWorktree();
    await commit(worktree, "b.txt", "from the run\n");
    git("checkout", "--quiet", "-b", "other");
    await commit(dir, "a.txt", "other\n");
    git("checkout", "--quiet", "main");
    await commit(dir, "a.txt", "main\n");
    expect(() => git("merge", "other")).toThrow();
    await expect(checkouts().merge("main", "run/a")).rejects.toThrow(
      /A merge is in progress/,
    );
    expect(git("rev-parse", "--verify", "MERGE_HEAD")).not.toBe("");
  });

  it("refuses a base that is checked out nowhere", async () => {
    runWorktree();
    git("checkout", "--quiet", "-b", "elsewhere");
    await expect(checkouts().merge("main", "run/a")).rejects.toThrow(
      /No checkout has the branch main checked out/,
    );
  });
});

describe("the history of a file", () => {
  it("names the newest commit that changed the file, null for none", async () => {
    await commit(dir, "history.md", "one\n");
    const first = git("rev-parse", "HEAD");
    await commit(dir, "b.txt", "other\n");
    expect(await checkouts().lastCommitOf("history.md")).toBe(first);
    expect(await checkouts().lastCommitOf("missing.md")).toBeNull();
  });

  it("tells whether a commit lies in the history of another", async () => {
    const earlier = git("rev-parse", "HEAD");
    await commit(dir, "b.txt", "other\n");
    const later = git("rev-parse", "HEAD");
    expect(await checkouts().isAncestor(earlier, later)).toBe(true);
    expect(await checkouts().isAncestor(later, earlier)).toBe(false);
    await expect(
      checkouts().isAncestor("0000000000000000000000000000000000000000", later),
    ).rejects.toThrow(RunCheckoutError);
  });
});

describe("command action records", () => {
  it("reports an unknown outcome when the worker disappeared without a result", async () => {
    const hooks = createRunHooks(dir, async () => []);
    const event = {
      event: "run.started",
      run: "lost",
      branch: "main",
      base: "main",
      merge: "human",
      commit: git("rev-parse", "HEAD"),
    } as const;
    await hooks.start(join(dir, "gone"), event, [
      { on: "run.started", command: "echo hello" },
    ]);
    const root = join(dir, ".git", "oxolotl", "actions");
    const record = (await readdir(root, { recursive: true })).find((file) =>
      file.endsWith("action.json"),
    );
    if (!record) throw new Error("Missing action record");
    const exited = spawnSync(process.execPath, ["-e", "process.exit(0)"]);
    expect(exited.status).toBe(0);
    await writeFile(
      join(root, record),
      JSON.stringify({
        event,
        action: { command: "echo hello" },
        pid: exited.pid,
      }),
    );
    expect(await actionsOf(dir, "lost")).toMatchObject([
      {
        status: "aborted",
        reason: expect.stringMatching(/Unknown result.*agent's sandbox/),
      },
    ]);
  });

  it("keeps a failed launch when the run checkout has vanished", async () => {
    const hooks = createRunHooks(dir, async () => []);
    await hooks.start(
      join(dir, "gone"),
      {
        event: "run.started",
        run: "lost",
        branch: "main",
        base: "main",
        merge: "human",
        commit: git("rev-parse", "HEAD"),
      },
      [{ on: "run.started", command: "echo hello" }],
    );
    expect(await actionsOf(dir, "lost")).toMatchObject([
      {
        status: "failed",
        exitCode: null,
        output: expect.stringContaining("ENOENT"),
      },
    ]);
  });

  const started = () =>
    ({
      event: "run.started",
      run: "run_1",
      branch: "main",
      base: "main",
      merge: "human",
      commit: git("rev-parse", "HEAD"),
    }) as const;
  const waiting = `node -e "setTimeout(() => {}, 1500)"`;

  it("reports an action whose process number went to another user as aborted", async () => {
    const hooks = createRunHooks(dir, async () => []);
    await hooks.start(dir, started(), [
      { on: "run.started", command: waiting },
    ]);
    const kill = vi.spyOn(process, "kill").mockImplementation(() => {
      throw Object.assign(new Error("kill EPERM"), { code: "EPERM" });
    });
    try {
      expect(await actionsOf(dir, "run_1")).toMatchObject([
        { status: "aborted" },
      ]);
    } finally {
      kill.mockRestore();
    }
    await vi.waitFor(
      async () =>
        expect(await actionsOf(dir, "run_1")).toMatchObject([
          { status: "succeeded" },
        ]),
      { timeout: 5000 },
    );
  });

  it("lists the actions in the order they started", async () => {
    const hooks = createRunHooks(dir, async () => []);
    const { event: _, ...run } = started();
    const ended = { item: "010-a", outcome: "completed", report: "r.md" };
    for (const event of [
      { ...run, event: "run.started" },
      { ...run, ...ended, event: "item.ended" },
      { ...run, event: "feature.completed", feature: "a" },
      { ...run, ...ended, event: "run.ended" },
    ] as HookEvent[])
      await hooks.start(dir, event, [{ on: event.event, command: "exit 0" }]);
    expect(
      (await actionsOf(dir, "run_1")).map(({ event }) => event.event),
    ).toEqual(["run.started", "item.ended", "feature.completed", "run.ended"]);
  });

  it("warns instead of failing the transition when no action can be kept", async () => {
    await writeFile(join(dir, ".git", "oxolotl"), "a file in the way");
    const warn = vi.spyOn(process, "emitWarning").mockImplementation(() => {});
    try {
      const hooks = createRunHooks(dir, async () => []);
      await hooks.start(dir, started(), [
        { on: "run.started", command: "echo hello" },
      ]);
      expect(warn).toHaveBeenCalledWith(
        expect.stringMatching(/run\.started of run run_1.*Git directory/),
      );
    } finally {
      warn.mockRestore();
    }
  });

  it("starts a command without the variable that turns an Electron app into Node", async () => {
    const hooks = createRunHooks(dir, async () => []);
    await hooks.start(dir, started(), [
      {
        on: "run.started",
        command: `node -e "process.exit('ELECTRON_RUN_AS_NODE' in process.env ? 1 : 0)"`,
      },
    ]);
    await vi.waitFor(
      async () =>
        expect(await actionsOf(dir, "run_1")).toMatchObject([
          { status: "succeeded" },
        ]),
      { timeout: 5000 },
    );
  });
});
