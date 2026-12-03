// The worker's memory of what the runner said about runs (docs/domain-model.md, "Nothing is
// mirrored"): each call of Orca's CLI costs a process of ~0.55 s (docs/orca-facts.md, "Plugin
// worker"), so every request of every view shares one memory and one call per question.
import type { Runner, RunTask } from "../../logic/runner.contract/index.ts";

/** What the status of a run reads of the runner; an answer may come from memory. */
export type RunnerReads = Pick<Runner, "coordinatorClosed" | "tasksOf"> & {
  /**
   * Every task of the run, read after a closed coordinator was seen, so the coordinator can add
   * none any more; replaces the tasks in memory. Throws like tasksOf.
   */
  confirmedTasksOf(runId: string): Promise<RunTask[]>;
};

/** The runner reads of the project in this folder. */
export type RunnerReadsOf = (projectDir: string) => RunnerReads;

export type RunnerCache = {
  readsOf: RunnerReadsOf;
  /** An agent changed state: the tasks of every run and every open coordinator may have moved. */
  agentsChanged(): void;
};

/**
 * How long an open coordinator is answered from memory. Closing a tab sends no event
 * (docs/orca-facts.md, "Agent states"), so only age finds it closed. The Runs page and the status
 * bar ask every 5 s: two of their rounds share one read, and a closed tab shows as such within
 * 10 s plus one round.
 */
export const OPEN_COORDINATOR_MS = 10_000;

/** One memory per project runner; `now` is the clock in milliseconds. */
export function createRunnerCache(
  runnerOf: (projectDir: string) => Runner,
  now: () => number = Date.now,
): RunnerCache {
  const projects = new Map<string, ProjectReads>();
  return {
    readsOf(projectDir) {
      let project = projects.get(projectDir);
      if (project === undefined) {
        project = projectReads(runnerOf(projectDir), now);
        projects.set(projectDir, project);
      }
      return project.reads;
    },
    agentsChanged() {
      for (const project of projects.values()) project.forgetMoving();
    },
  };
}

type ProjectReads = { reads: RunnerReads; forgetMoving(): void };

type OpenAnswer = { closed: Promise<boolean>; askedAt: number };

function projectReads(runner: Runner, now: () => number): ProjectReads {
  const tasks = new Map<string, Promise<RunTask[]>>();
  // Reads in flight of confirmedTasksOf. Any read that started after a closed coordinator was seen
  // is complete, so every caller may share it.
  const confirming = new Map<string, Promise<RunTask[]>>();
  // A coordinator that closed stays closed.
  const closed = new Set<string>();
  const open = new Map<string, OpenAnswer>();
  const askCoordinator = (handle: string): Promise<boolean> => {
    const answer = runner.coordinatorClosed(handle).then((ended) => {
      if (ended) closed.add(handle);
      return ended;
    });
    const entry = { closed: answer, askedAt: now() };
    open.set(handle, entry);
    answer.catch(() => {
      if (open.get(handle) === entry) open.delete(handle);
    });
    return answer;
  };
  return {
    reads: {
      async coordinatorClosed(handle) {
        if (closed.has(handle)) return true;
        const known = open.get(handle);
        return known !== undefined &&
          now() - known.askedAt < OPEN_COORDINATOR_MS
          ? known.closed
          : askCoordinator(handle);
      },
      tasksOf: (runId) => shared(tasks, runId, () => runner.tasksOf(runId)),
      confirmedTasksOf(runId) {
        const inFlight = confirming.get(runId);
        if (inFlight !== undefined) return inFlight;
        const read = runner.tasksOf(runId);
        confirming.set(runId, read);
        tasks.set(runId, read);
        const settled = () => {
          if (confirming.get(runId) === read) confirming.delete(runId);
        };
        read.then(settled, () => {
          settled();
          if (tasks.get(runId) === read) tasks.delete(runId);
        });
        return read;
      },
    },
    forgetMoving() {
      tasks.clear();
      confirming.clear();
      open.clear();
    },
  };
}

/** The read in memory under `key`, or a new one kept there; a failed read is forgotten. */
function shared<Value>(
  memory: Map<string, Promise<Value>>,
  key: string,
  read: () => Promise<Value>,
): Promise<Value> {
  const known = memory.get(key);
  if (known !== undefined) return known;
  const answer = read();
  memory.set(key, answer);
  answer.catch(() => {
    if (memory.get(key) === answer) memory.delete(key);
  });
  return answer;
}
