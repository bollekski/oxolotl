import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { cliName } from "../../src/cross-cutting/product.model/index.ts";
import { createMarkdownDocumentStore } from "../../src/data/document-store.markdown/index.ts";
import type { ProjectSettings } from "../../src/data/project-settings.contract/index.ts";
import { createJsonProjectSettings } from "../../src/data/project-settings.json/index.ts";
import type {
  RunCheckouts,
  RunRecord,
} from "../../src/data/run-checkouts.contract/index.ts";
import { createMarkdownWorkStore } from "../../src/data/work-store.markdown/index.ts";
import type { AgentCatalog } from "../../src/logic/agent-catalog.contract/index.ts";
import { createEvolution } from "../../src/logic/evolution/index.ts";
import type { CoachStart } from "../../src/logic/evolution.contract/index.ts";
import {
  createPipelines,
  createRuns,
  createSessions,
} from "../../src/logic/pipeline/index.ts";
import type {
  AgentLaunch,
  CoordinatorStart,
  Runner,
  RunPlan,
  RunTask,
  WorktreeAgentLaunch,
} from "../../src/logic/runner.contract/index.ts";
import {
  RunnerError,
  UnknownRunError,
} from "../../src/logic/runner.contract/index.ts";
import { createWork } from "../../src/logic/work/index.ts";
import {
  noTaskCommands,
  pipelinesAt,
  settingsAt,
  slashSkills,
} from "./run-stubs.ts";

// A copy of test/fixtures/run with more items, a runner and run checkouts that keep what the runs
// ask of them. Runs write into the copy: the run's worktree is the copy's folder `worktree`.

const added: Record<string, string> = {
  "reqs/050-bug.md":
    "---\ntype: bug\nblocked_by: [010-ready]\n---\n# Bug after ready\n\n- [ ] Fixed\n",
  "reqs/060-built.md":
    "---\ntype: story\nbuilt: abc1234\n---\n# Built story\n\n- [x] Met\n",
  "reqs/todos/later.md":
    "---\ntype: todo\ndue: 2999-01-01\n---\n# Later todo\n\nMeasure again.\n",
  "reqs/todos/finished.md":
    "---\ntype: todo\ndone: 2026-11-01 10:00\n---\n# Finished todo\n",
  "reqs/debt/shortcut.md":
    "---\ntrigger: [plan]\nstate: accepted\nrefs: [010-ready, docs/brief.md]\n---\n# Shortcut\n\nIt costs time.\n",
  "reqs/debt/paid.md": "---\ntrigger: [plan]\nstate: paid\n---\n# Paid\n",
};

export type Recording = {
  runner: Runner & {
    plans: RunPlan[];
    coordinators: CoordinatorStart[];
    /** The single sessions it was asked to start. */
    sessions: (AgentLaunch | WorktreeAgentLaunch)[];
    /** The tasks of each run the runner knows. */
    tasks: Map<string, RunTask[]>;
    closed: Set<string>;
  };
  checkouts: RunCheckouts & {
    commits: { folder: string; files: string[]; message: string }[];
    saved: RunRecord[];
    merges: { base: string; branch: string }[];
  };
  /** The agent catalog the runs and the worker read. */
  agents: AgentCatalog;
  /** The calls to the runner and the checkouts that change something, in order. */
  calls: string[];
  /** The folders a merge asked to start a coach session in, and what each ask answers. */
  evolution: { folders: string[]; answer: CoachStart };
};

export function recording(project: string): Recording {
  const calls: string[] = [];
  const plans: RunPlan[] = [];
  const coordinators: CoordinatorStart[] = [];
  const sessions: Recording["runner"]["sessions"] = [];
  const tasks = new Map<string, RunTask[]>();
  const closed = new Set<string>();
  const commits: Recording["checkouts"]["commits"] = [];
  const saved: RunRecord[] = [];
  const merges: Recording["checkouts"]["merges"] = [];
  return {
    calls,
    agents: slashSkills(),
    runner: {
      name: "fake",
      plans,
      coordinators,
      sessions,
      tasks,
      closed,
      taskExecutions: async () => new Map(),
      runsOf: async () => [],
      userMessages: async () => new Map(),
      // The process runs as the coordinator started last, as advance does in its terminal.
      ownSession: () => {
        const latest = coordinators.length;
        if (latest === 0)
          throw new RunnerError("no_runner_session", "no coordinator started");
        return `term_${latest}`;
      },
      ...noTaskCommands,
      launchAgent: async (launch) => {
        calls.push("launchAgent");
        sessions.push(launch);
        return { handle: `term_session_${sessions.length}` };
      },
      launchAgentInWorktree: async (launch) => {
        calls.push("launchAgentInWorktree");
        sessions.push(launch);
        return {
          handle: `term_session_${sessions.length}`,
          worktree: { path: join(project, "worktree"), branch: "session/x" },
        };
      },
      installedAgents: async () => ["agent-a"],
      defaultAgent: "agent-a",
      create: async (plan) => {
        calls.push("create");
        plans.push(plan);
        const runId = `run_${plans.length}`;
        tasks.set(
          runId,
          plan.tasks.map((task, index) => ({
            taskId: `task_${index + 1}`,
            title: task.title,
            state: "open",
            worker: null,
          })),
        );
        return {
          runId,
          worktree:
            plan.place.kind === "checkout"
              ? { path: plan.place.path, branch: plan.place.branch }
              : { path: join(project, "worktree"), branch: "run/x" },
          tasks: plan.tasks.map((task, index) => ({
            key: task.key,
            taskId: `task_${index + 1}`,
          })),
        };
      },
      startCoordinator: async (start) => {
        calls.push("startCoordinator");
        coordinators.push(start);
        return { handle: `term_${coordinators.length}` };
      },
      coordinatorClosed: async (handle) => closed.has(handle),
      tasksOf: async (runId) => {
        const listed = tasks.get(runId);
        if (listed === undefined) {
          throw new UnknownRunError("run_not_found", `no run ${runId}`);
        }
        return listed;
      },
      runOf: async (item) => {
        for (const [runId, listed] of tasks) {
          const own = listed.filter(({ title }) =>
            title.startsWith(`${item} `),
          );
          if (own.length > 0) return { runId, tasks: own };
        }
        return null;
      },
      addTasks: async () => {
        throw new Error("start and merge add no tasks to a run");
      },
    },
    checkouts: {
      commits,
      saved,
      merges,
      current: async () => ({ path: project, branch: "main" }),
      uncommitted: async () => [],
      fileAt: async () => {
        throw new Error("start and merge read no earlier commit");
      },
      changedFiles: async () => {
        throw new Error("start and merge compare no commits");
      },
      fileChanges: async () => {
        throw new Error("start and merge compare no commits");
      },
      commit: async (folder, files, message) => {
        calls.push("commit");
        commits.push({ folder, files, message });
      },
      record: async (run) => {
        saved.push(run);
      },
      pointsOf: async () => [],
      appendPoint: async () => {
        throw new Error("Unexpected point");
      },
      recordCanaryTasks: async () => {
        throw new Error("start and merge add no tasks to a run");
      },
      recordOf: async (runId) =>
        saved.find((run) => run.runId === runId) ?? null,
      records: async () => saved,
      merge: async (base, branch) => {
        merges.push({ base, branch });
        return { outcome: "merged", commit: "c0ffee1" };
      },
      lastCommitOf: async () => {
        throw new Error("start and merge read no history");
      },
      isAncestor: async () => {
        throw new Error("start and merge read no history");
      },
    },
    evolution: { folders: [], answer: { outcome: "not-due", trigger: "off" } },
  };
}

/** A project of its own, with a copy of it as the folder of the run's worktree. */
export async function runProject(): Promise<string> {
  const project = await mkdtemp(join(tmpdir(), "oxolotl-run-"));
  const fixture = join(import.meta.dirname, "../fixtures/run");
  for (const folder of [project, join(project, "worktree")]) {
    await cp(fixture, folder, { recursive: true });
    for (const [file, content] of Object.entries(added)) {
      await mkdir(dirname(join(folder, file)), { recursive: true });
      await writeFile(join(folder, file), content);
    }
  }
  return project;
}

export function removeRunProject(project: string): Promise<void> {
  return rm(project, { recursive: true, force: true });
}

export const workAt = (folder: string, checkouts: Recording["checkouts"]) =>
  createWork(
    createMarkdownWorkStore({ projectDir: folder, workDir: "reqs", checkouts }),
    createMarkdownDocumentStore({ projectDir: folder }),
    () => "2026-11-24",
  );

export function sessionsOf(
  project: string,
  { runner, checkouts }: Pick<Recording, "runner" | "checkouts">,
  cli = cliName,
) {
  const settings = createJsonProjectSettings({ projectDir: project });
  return createSessions({
    work: workAt(project, checkouts),
    pipelines: createPipelines(settings),
    settings,
    runner,
    checkouts,
    cli,
  });
}

export function runsOf(
  project: string,
  {
    runner,
    checkouts,
    agents = slashSkills(),
    evolution = { folders: [], answer: { outcome: "not-due", trigger: "off" } },
  }: Pick<Recording, "runner" | "checkouts"> &
    Partial<Pick<Recording, "agents" | "evolution">>,
  settings: ProjectSettings = createJsonProjectSettings({
    projectDir: project,
  }),
  cli = cliName,
) {
  return createRuns({
    cli,
    work: workAt(project, checkouts),
    workAt: async (folder) => workAt(folder, checkouts),
    pipelines: createPipelines(settings),
    settings,
    pipelinesAt: async (folder) =>
      folder === project ? createPipelines(settings) : pipelinesAt(folder),
    settingsAt: async (folder) =>
      folder === project ? settings : settingsAt(folder),
    runner,
    agents,
    evolution: createEvolution({
      settings: createJsonProjectSettings({ projectDir: project }),
      runner,
      workspace: project,
      work: workAt(project, checkouts),
      checkouts,
    }),
    evolutionAt: async (folder) => ({
      afterMerge: async () => {
        evolution.folders.push(folder);
        return evolution.answer;
      },
    }),
    checkouts,
    reports: {
      load: async () => null,
      save: async (id) => ({
        file: `.oxolotl/runs/${id}.md`,
        commit: "test-report",
      }),
    },
  });
}
