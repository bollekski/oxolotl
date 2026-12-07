import { execFile } from "node:child_process";
import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it } from "vitest";
import { cliName } from "../../src/cross-cutting/product.model/index.ts";
import { createMarkdownDocumentStore } from "../../src/data/document-store.markdown/index.ts";
import { createJsonProjectSettings } from "../../src/data/project-settings.json/index.ts";
import { createGitRunCheckouts } from "../../src/data/run-checkouts.git/index.ts";
import type { WorkStore } from "../../src/data/work-store.contract/index.ts";
import { createMarkdownWorkStore } from "../../src/data/work-store.markdown/index.ts";
import { createPipelines, createRuns } from "../../src/logic/pipeline/index.ts";
import type {
  Runner,
  RunTask,
  StoryRun,
} from "../../src/logic/runner.contract/index.ts";
import { createWork } from "../../src/logic/work/index.ts";
import { untouched } from "./run-stubs.ts";

// A fix round that changed no file beside the item's record and its run report leads to no
// further fix round: run advance hands the open criteria to the user. The project is a git
// repository whose commits play the builds and verdicts of a run.

const run = promisify(execFile);
const fixture = join(import.meta.dirname, "../fixtures/run");
const story = "030-unmet";
const projects: string[] = [];

afterEach(async () => {
  for (const project of projects.splice(0)) {
    await rm(project, { recursive: true, force: true });
  }
});

async function git(project: string, ...args: string[]): Promise<string> {
  const { stdout } = await run(
    "git",
    ["-c", "user.name=test", "-c", "user.email=test@example.com", ...args],
    { cwd: project },
  );
  return stdout.trim();
}

/** Writes the files and commits them; returns the commit. */
async function commit(
  project: string,
  files: Record<string, string>,
): Promise<string> {
  for (const [file, content] of Object.entries(files)) {
    await mkdir(dirname(join(project, file)), { recursive: true });
    await writeFile(join(project, file), content);
  }
  await git(project, "add", "--all");
  await git(project, "commit", "--quiet", "-m", "step");
  return git(project, "rev-parse", "HEAD");
}

const unmetStory = (built: string) =>
  [
    "---",
    "type: story",
    `built: ${built}`,
    `changes: ${built} verifier`,
    "---",
    "# Unmet story",
    "",
    "## Acceptance criteria",
    "- [ ] Open criterion",
    "  - unmet: only a live run proves it",
    "",
  ].join("\n");

const record = `reqs/${story}.md`;

/** A project whose first build had the verdict changes; returns it and the build's commit. */
async function judgedProject(): Promise<{ project: string; built: string }> {
  const project = await mkdtemp(join(tmpdir(), "oxolotl-progress-"));
  projects.push(project);
  await cp(fixture, project, { recursive: true });
  await git(project, "init", "--quiet");
  const built = await commit(project, { "code.txt": "first\n" });
  await commit(project, { [record]: unmetStory(built) });
  return { project, built };
}

const task = (title: string): RunTask => ({
  taskId: `task_${title.replaceAll(" ", "_")}`,
  title,
  state: "completed",
  worker: null,
});

const afterRound: StoryRun = {
  runId: "run_1",
  tasks: [
    task(`${story} build`),
    task(`${story} verify`),
    task(`${story} fix-1`),
    task(`${story} verify-1`),
  ],
};

function runner(): Runner & { addedTasks: number } {
  const refuse = async (): Promise<never> => {
    throw new Error("advance calls only runOf and addTasks");
  };
  const fake = {
    addedTasks: 0,
    taskExecutions: async () => new Map(),
    runsOf: async () => [],
    userMessages: async () => new Map(),
    ownHandleInShell: "$SELF",
    launchAgent: refuse,
    launchAgentInWorktree: refuse,
    agentChoices: {},
    skillInvocation: (_agent: string | null, skill: string) => `/${skill}`,
    agentSkills: () => {
      throw new Error("advance installs no skills");
    },
    installedAgents: refuse,
    coordinatorClosed: refuse,
    defaultAgent: "agent-a",
    tasksOf: refuse,
    create: refuse,
    startCoordinator: refuse,
    runOf: async () => afterRound,
    addTasks: async (
      _runId: string,
      _from: string,
      tasks: { key: string }[],
    ) => {
      fake.addedTasks += tasks.length;
      return tasks.map((planned, index) => ({
        key: planned.key,
        taskId: `task_new_${index + 1}`,
      }));
    },
  };
  return fake;
}

/** A store that keeps no history of its records in the project's commits. */
function withoutHistory({ builtAt: _builtAt, ...store }: WorkStore): WorkStore {
  return store;
}

function runsIn(
  project: string,
  fake: Runner,
  adaptStore: (store: WorkStore) => WorkStore = (store) => store,
) {
  const checkouts = createGitRunCheckouts({ projectDir: project });
  const settings = createJsonProjectSettings({ projectDir: project });
  return createRuns({
    ...untouched,
    cli: cliName,
    work: createWork(
      adaptStore(
        createMarkdownWorkStore({
          projectDir: project,
          workDir: "reqs",
          checkouts,
        }),
      ),
      createMarkdownDocumentStore({ projectDir: project }),
      () => "2026-12-02",
      settings,
    ),
    pipelines: createPipelines(settings),
    settings,
    runner: fake,
    checkouts,
    reports: {
      load: async () => null,
      save: async (item, _report) => ({
        file: `.oxolotl/runs/${item}.md`,
        commit: "c0ffee1",
      }),
    },
  });
}

describe("run advance after a fix round", () => {
  it("adds no fix round when the round changed no code, and hands the open criteria to the user", async () => {
    const { project } = await judgedProject();
    // The fix worker changed nothing and recorded HEAD, the verdict's commit, as its build.
    const head = await git(project, "rev-parse", "HEAD");
    await commit(project, {
      [record]: unmetStory(head),
      ".oxolotl/runs/030-unmet.md":
        "# Findings\n\n- Only a live run proves it.\n",
    });
    const fake = runner();
    expect(
      await runsIn(project, fake).advance(story, "default", "term_7"),
    ).toEqual({
      story,
      outcome: "no_progress",
      round: 1,
      openCriteria: ["Open criterion"],
    });
    expect(fake.addedTasks).toBe(0);
  });

  it("adds the next fix round when the round changed code", async () => {
    const { project } = await judgedProject();
    const fixed = await commit(project, { "code.txt": "second\n" });
    await commit(project, { [record]: unmetStory(fixed) });
    const fake = runner();
    expect(
      await runsIn(project, fake).advance(story, "default", "term_7"),
    ).toMatchObject({ outcome: "fix_round", round: 2 });
  });

  it("adds the next fix round when the item carried no build before the round", async () => {
    const { project } = await judgedProject();
    // At the build's commit the record did not exist, so it carried no earlier build.
    await git(project, "rm", "--quiet", record);
    const built = await commit(project, { "code.txt": "second\n" });
    await commit(project, { [record]: unmetStory(built) });
    expect(
      await runsIn(project, runner()).advance(story, "default", "term_7"),
    ).toMatchObject({ outcome: "fix_round", round: 2 });
  });

  it("adds the next fix round when the store keeps no history in the project's commits", async () => {
    const { project } = await judgedProject();
    const head = await git(project, "rev-parse", "HEAD");
    await commit(project, { [record]: unmetStory(head) });
    expect(
      await runsIn(project, runner(), withoutHistory).advance(
        story,
        "default",
        "term_7",
      ),
    ).toMatchObject({ outcome: "fix_round", round: 2 });
  });

  it("refuses an item that records no build after a fix round", async () => {
    const { project, built } = await judgedProject();
    await commit(project, {
      [record]: unmetStory(built).replace(`built: ${built}\n`, ""),
    });
    await expect(
      runsIn(project, runner()).advance(story, "default", "term_7"),
    ).rejects.toThrow(/records no build/);
  });

  it("refuses a build whose commit git does not hold", async () => {
    const { project } = await judgedProject();
    const missing = "0".repeat(40);
    await commit(project, { [record]: unmetStory(missing) });
    await expect(
      runsIn(project, runner()).advance(story, "default", "term_7"),
    ).rejects.toThrow(/holds no commit 0{40}/);
  });

  it("lets the user defer the run after a round without code change", async () => {
    const { project } = await judgedProject();
    const head = await git(project, "rev-parse", "HEAD");
    await commit(project, { [record]: unmetStory(head) });
    expect(await runsIn(project, runner()).defer(story, "default")).toEqual({
      story,
      runId: "run_1",
      rounds: 1,
      report: { file: ".oxolotl/runs/030-unmet.md", commit: "c0ffee1" },
    });
  });
});
