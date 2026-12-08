import { randomUUID } from "node:crypto";
import type {
  RunStore,
  StoredRun,
  StoredTask,
} from "../../data/run-store.contract/index.ts";
import {
  type AgentSessions,
  SessionNewsLost,
} from "../agent-sessions.contract/index.ts";
import {
  type AskedQuestion,
  type CreatedRun,
  type CreatedTask,
  type FinishedTask,
  objectiveLists,
  type PlannedTask,
  type QuestionAnswer,
  type ReadyTask,
  type RunFacade,
  RunnerError,
  type RunPlan,
  type StoryRun,
  type TaskFinish,
  UnknownRunError,
  type WorkerEvent,
  type WorkerStart,
} from "../runner.contract/index.ts";
import { takeNews } from "./news.ts";
import { isHeld, isReady, runTaskOf, taskOf, withTask } from "./rules.ts";

// The task graph of a run for a runner that only supervises agents (docs/components.md,
// "task-graph"): it answers the run facade from the run store and drives the runner's agent
// sessions. Coordinator and workers call it from processes of their own, so every state lives in
// the store.

type TaskGraphSettings = {
  sessions: AgentSessions;
  store: RunStore;
};

// A change can arrive between the fresh read and the runner's wait subscription.
const waitRescanMs = 1000;

/** The session a worker took a task in, and the brief that was its first prompt. */
export type WorkerSession = { session: string; brief: string };

export type TaskGraph = RunFacade & {
  /**
   * The worker session of each requested task a worker took, keyed by task ID, also after the task
   * ended, so usage and user messages find it. Throws UnknownRunError for an unknown run.
   */
  workerSessions(
    runId: string,
    taskIds: string[],
  ): Promise<Map<string, WorkerSession>>;
};

export function createTaskGraph({
  sessions,
  store,
}: TaskGraphSettings): TaskGraph {
  const runOfId = (runId: string) => knownRun(store, runId);
  return {
    create: (plan) => createRun(sessions, store, plan),
    runOf: async (item) => (await storyRuns(store, item))[0] ?? null,
    runsOf: (item) => storyRuns(store, item),
    tasksOf: async (runId) => (await runOfId(runId)).tasks.map(runTaskOf),
    addTasks: (runId, tasks) => addTasks(store, runId, tasks),
    readyTasks: async (runId) => readyTasks(await runOfId(runId)),
    startWorker: (start) => startWorker(sessions, store, start),
    waitForWorkers: (runId, timeoutMs) =>
      waitForWorkers(sessions, store, runId, timeoutMs),
    finishTask: (finish) => finishTask(sessions, store, finish),
    askCoordinator: (question) => askCoordinator(sessions, store, question),
    answerQuestion: (answer) => answerQuestion(sessions, store, answer),
    workerSessions: async (runId, taskIds) =>
      workerSessions(await runOfId(runId), taskIds),
  };
}

async function createRun(
  sessions: AgentSessions,
  store: RunStore,
  plan: RunPlan,
): Promise<CreatedRun> {
  const worktree =
    plan.place.kind === "worktree"
      ? await sessions.createWorktree({
          item: plan.items[0],
          base: plan.place.base,
        })
      : { path: plan.place.path, branch: plan.place.branch };
  const { tasks, created } = plannedTasks([], plan.tasks);
  const run: StoredRun = {
    runId: `run_${randomUUID().slice(0, 8)}`,
    objective: plan.objective,
    created: new Date().toISOString(),
    worktree,
    tasks,
    news: [],
    questions: 0,
  };
  await store.add(run);
  return { runId: run.runId, worktree, tasks: created };
}

/** The planned tasks as stored tasks numbered after the existing ones, deps as task ids. */
function plannedTasks(
  existing: StoredTask[],
  planned: PlannedTask[],
): { tasks: StoredTask[]; created: CreatedTask[] } {
  const created: CreatedTask[] = [];
  const tasks: StoredTask[] = [];
  for (const task of planned) {
    const taskId = `task_${existing.length + tasks.length + 1}`;
    tasks.push({
      taskId,
      title: task.title,
      brief: task.brief,
      deps: task.deps.map((key) => depOf(created, key, task)),
      session: null,
      outcome: null,
      question: null,
      noticed: null,
    });
    created.push({ key: task.key, taskId });
  }
  return { tasks, created };
}

function depOf(created: CreatedTask[], key: string, task: PlannedTask): string {
  const dep = created.find((candidate) => candidate.key === key);
  if (dep === undefined) {
    throw new Error(
      `The task ${task.key} waits for ${key}, which the plan does not create before it. Order the plan so every dep comes first.`,
    );
  }
  return dep.taskId;
}

async function storyRuns(store: RunStore, item: string): Promise<StoryRun[]> {
  return (await store.list())
    .filter((run) => objectiveLists(run.objective, item))
    .map((run) => ({
      runId: run.runId,
      tasks: run.tasks
        .filter((task) => task.title.startsWith(`${item} `))
        .map(runTaskOf),
    }));
}

async function knownRun(store: RunStore, runId: string): Promise<StoredRun> {
  const run = await store.read(runId);
  if (run === null) throw unknownRun(runId);
  return run;
}

function unknownRun(runId: string): UnknownRunError {
  return new UnknownRunError(
    "run_not_found",
    `The task graph holds no run ${runId}. Name a run that oxo run start created.`,
  );
}

async function addTasks(
  store: RunStore,
  runId: string,
  planned: PlannedTask[],
): Promise<CreatedTask[]> {
  await knownRun(store, runId);
  return store.update(runId, (run) => {
    const { tasks, created } = plannedTasks(run.tasks, planned);
    return {
      run: { ...run, tasks: [...run.tasks, ...tasks] },
      result: created,
    };
  });
}

function readyTasks(run: StoredRun): ReadyTask[] {
  return run.tasks
    .filter((task) => isReady(run, task))
    .map(({ taskId, title }) => ({ taskId, title }));
}

async function startWorker(
  sessions: AgentSessions,
  store: RunStore,
  { runId, taskId, agent, model, effort }: WorkerStart,
): Promise<void> {
  await knownRun(store, runId);
  await store.update(runId, async (run) => {
    const task = readyTask(run, taskId);
    const session = await sessions.startSession({
      workspace: run.worktree.path,
      agent,
      model,
      effort,
      prompt: task.brief,
    });
    return { run: withTask(run, { ...task, session }), result: undefined };
  });
}

function readyTask(run: StoredRun, taskId: string): StoredTask {
  const task = run.tasks.find((candidate) => candidate.taskId === taskId);
  if (task === undefined) {
    throw new RunnerError(
      "task_not_found",
      `The run ${run.runId} has no task ${taskId}. Start one of oxo run ready.`,
    );
  }
  if (!isReady(run, task)) {
    throw new RunnerError(
      "task_not_ready",
      `The task ${taskId} of the run ${run.runId} is not ready: a worker took it, it ended, or a dep has not completed. Start one of oxo run ready.`,
    );
  }
  return task;
}

/**
 * Every round reads the sessions afresh, so news the runner dropped costs no finished task: the
 * workers' reports wait in the store, and the states tell what the sessions do now.
 */
async function waitForWorkers(
  sessions: AgentSessions,
  store: RunStore,
  runId: string,
  timeoutMs: number,
): Promise<WorkerEvent[]> {
  const deadline = performance.now() + timeoutMs;
  for (;;) {
    const watched = heldSessions(await knownRun(store, runId));
    const states = await sessions.states(watched);
    const events = await store.update(runId, (run) => takeNews(run, states));
    const remaining = Math.ceil(deadline - performance.now());
    if (events.length > 0 || remaining <= 0) return events;
    try {
      await sessions.waitForNews(watched, Math.min(remaining, waitRescanMs));
    } catch (error) {
      if (!(error instanceof SessionNewsLost)) throw error;
    }
  }
}

function heldSessions(run: StoredRun): string[] {
  return run.tasks.flatMap((task) => (isHeld(task) ? [task.session] : []));
}

async function finishTask(
  sessions: AgentSessions,
  store: RunStore,
  { outcome, summary, result }: TaskFinish,
): Promise<FinishedTask> {
  const session = sessions.ownSession();
  const { runId, taskId } = await heldTask(session, store);
  await store.update(runId, (run) => ({
    run: {
      ...withTask(run, {
        ...requireHeldTask(run, taskId, session),
        outcome: { state: outcome, summary, result },
      }),
      news: [
        ...run.news,
        {
          kind: outcome === "completed" ? "finished" : "failed",
          taskId,
          summary,
          result,
        },
      ],
    },
    result: undefined,
  }));
  return { runId, taskId };
}

async function askCoordinator(
  sessions: AgentSessions,
  store: RunStore,
  question: string,
): Promise<AskedQuestion> {
  const session = sessions.ownSession();
  const { runId, taskId } = await heldTask(session, store);
  return store.update(runId, (run) => {
    const questionId = `question_${run.questions + 1}`;
    return {
      run: {
        ...withTask(run, {
          ...requireHeldTask(run, taskId, session),
          question: questionId,
        }),
        questions: run.questions + 1,
        news: [...run.news, { kind: "asking", taskId, questionId, question }],
      },
      result: { questionId },
    };
  });
}

async function answerQuestion(
  sessions: AgentSessions,
  store: RunStore,
  { runId, questionId, answer }: QuestionAnswer,
): Promise<void> {
  await knownRun(store, runId);
  await store.update(runId, async (run) => {
    const task = run.tasks.find(
      (candidate) => candidate.question === questionId,
    );
    if (task === undefined || !isHeld(task)) {
      throw new RunnerError(
        "question_not_open",
        `No worker of the run ${runId} waits for an answer to ${questionId}. Answer a question oxo run wait named.`,
      );
    }
    await sessions.prompt(task.session, answer);
    return {
      run: withTask(run, { ...task, question: null }),
      result: undefined,
    };
  });
}

/** The task the worker session this process runs in holds, across the store's runs. */
async function heldTask(
  session: string,
  store: RunStore,
): Promise<FinishedTask> {
  for (const run of await store.list()) {
    const task = run.tasks.find(
      (candidate) => isHeld(candidate) && candidate.session === session,
    );
    if (task !== undefined) return { runId: run.runId, taskId: task.taskId };
  }
  throw noHeldTask(session);
}

function requireHeldTask(
  run: StoredRun,
  taskId: string,
  session: string,
): StoredTask {
  const task = taskOf(run, taskId);
  if (!isHeld(task) || task.session !== session) throw noHeldTask(session);
  return task;
}

function noHeldTask(session: string): RunnerError {
  return new RunnerError(
    "no_held_task",
    `The session ${session} holds no task of a run. Run this command in the session of the worker that holds the task.`,
  );
}

function workerSessions(
  run: StoredRun,
  taskIds: string[],
): Map<string, WorkerSession> {
  const found = new Map<string, WorkerSession>();
  for (const task of run.tasks) {
    if (taskIds.includes(task.taskId) && task.session !== null)
      found.set(task.taskId, { session: task.session, brief: task.brief });
  }
  return found;
}
