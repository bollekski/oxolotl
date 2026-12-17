import type { Measured, UserMessage } from "../agent-catalog.contract/index.ts";

export type { Measured, UserMessage };

// The runner that carries a run (ADR-0006, ADR-0012): a worktree on a branch of its own or an
// existing checkout, a run, and one task per planned step. The pipeline plans the run, the runner
// creates it.

/** One task of a run plan. */
export type PlannedTask = {
  /** The key the plan gives the task, unique in the plan, such as the id of its step. */
  key: string;
  title: string;
  /** The task's spec, as the worker gets it. */
  brief: string;
  /** Keys of tasks earlier in the plan that this one waits for. */
  deps: string[];
};

/** Where a run works. */
type RunPlace =
  /** A new worktree on a branch of its own, starting from the branch `base`. */
  | { kind: "worktree"; base: string }
  /** The existing checkout in this folder, on its current branch. */
  | { kind: "checkout"; path: string; branch: string };

export type RunPlan = {
  /** The ids of the items the run works, in their order. */
  items: [string, ...string[]];
  /**
   * What the run is for, one line: the ids of the items separated by spaces, a colon and a space,
   * then any text; runOf finds the run by it.
   */
  objective: string;
  place: RunPlace;
  /** Ordered so that every dep comes before the task that waits for it. */
  tasks: PlannedTask[];
};

/**
 * Whether a run's objective lists the item's id among the ids before its colon (RunPlan.objective).
 */
export function objectiveLists(objective: string, item: string): boolean {
  const end = objective.indexOf(": ");
  return end !== -1 && objective.slice(0, end).split(" ").includes(item);
}

/** A task of the plan as the runner created it. */
export type CreatedTask = { key: string; taskId: string };

export type CreatedRun = {
  runId: string;
  /** Where the run works: its new worktree, or the checkout the plan named. */
  worktree: { path: string; branch: string };
  /** In the order of the plan. */
  tasks: CreatedTask[];
};

/** A task of a run that waits for no other task and that no worker holds yet. */
export type ReadyTask = { taskId: string; title: string };

/** A worker to start for a ready task, from the agent session that runs the call. */
export type WorkerStart = {
  runId: string;
  taskId: string;
  /** The runner's name of the agent; null for the runner's default. */
  agent: string | null;
  /** null leaves it to the agent; an effort needs a model. */
  model: string | null;
  effort: string | null;
};

/** How a worker left its task: done with its work, or unable to finish it. */
export type TaskOutcome = "completed" | "failed";

/**
 * A worker's report on the task its own agent session holds. The worker's brief is written before
 * the runner names the run and the task, so the runner finds them by the session.
 */
export type TaskFinish = {
  outcome: TaskOutcome;
  /** One line for the coordinator. */
  summary: string;
  /** What the worker did, found and left open. */
  result: string;
};

/** The task a worker reported, as the runner found it by the worker's session. */
export type FinishedTask = { runId: string; taskId: string };

/** The coordinator's answer to a worker's question, sent from the coordinator's own session. */
export type QuestionAnswer = {
  runId: string;
  /** The question as `waitForWorkers` named it. */
  questionId: string;
  answer: string;
};

/** News of a run's workers for its coordinator. */
export type WorkerEvent =
  /** A worker finished its task; its result may still list problems it found. */
  | { kind: "finished"; taskId: string; summary: string; result: string }
  /** A worker could not finish its task. */
  | { kind: "failed"; taskId: string; summary: string; result: string }
  /** A worker asks the coordinator; the question waits for an answer. */
  | {
      kind: "asking";
      taskId: string | null;
      questionId: string;
      question: string;
    }
  /** A worker stopped and needs the coordinator to act, such as ending its turn without a report. */
  | { kind: "blocked"; taskId: string | null; summary: string; reason: string };

/** A question to the coordinator as the runner took it. */
export type AskedQuestion = { questionId: string };

/** A task of an existing run, as the runner lists it. */
export type RunTask = {
  /** The current dispatch, when the runner identifies it. */
  dispatchId?: string;
  taskId: string;
  title: string;
  /** open until its worker finished it (completed) or gave up on it (failed). */
  state: RunTaskState;
  /** The runner's id of the agent session whose worker holds the task now; null while none does. */
  worker: string | null;
};

export type RunTaskState = "open" | "completed" | "failed";

/** An existing run, seen for one item: the tasks whose titles start with the item's id. */
export type StoryRun = { runId: string; tasks: RunTask[] };

/** Measurements of the worker that executed a task. Counts and durations may be partial. */
export type TaskExecution = {
  agent: Measured<string>;
  model: Measured<string>;
  effort: Measured<string>;
  inputTokens: Measured<number>;
  outputTokens: Measured<number>;
  cacheReadTokens: Measured<number>;
  cacheWriteTokens: Measured<number>;
  cost: Measured<{ amount: number; currency: string }>;
  durationMs: Measured<number>;
  /**
   * Messages the user typed into the task's session during the task, without the dispatch prompt
   * and the runner's own notices. Only the count leaves the runner, never the text.
   */
  userMessages: Measured<number>;
};

/** An agent session to start in a workspace. */
export type AgentLaunch = {
  /** The folder of the workspace, the agent's working directory. */
  workspace: string;
  /** The runner's name of the agent; null for the runner's default. */
  agent: string | null;
  /** null leaves it to the agent; an effort needs a model. */
  model: string | null;
  effort: string | null;
  /**
   * The agent's first prompt. A skill it calls with a leading `/` is written the way the agent
   * calls skills; everything else arrives as it is.
   */
  prompt: string;
};

/** A null agent selects the one running in the watched session. */
export type CompanionLaunch = AgentLaunch & { session: string };

/** The code of the RunnerError for a session without a running agent. */
export const sessionUnavailable = "session_unavailable";

export function unavailableSession(session: string): RunnerError {
  return new RunnerError(
    sessionUnavailable,
    `Session ${session} has no running agent. Choose a running agent session and try again.`,
  );
}

/** An agent session as the runner started it. */
export type StartedAgent = {
  /** The runner's id of the session. */
  handle: string;
};

/** An agent session to start in a new worktree on a branch of its own. */
export type WorktreeAgentLaunch = Omit<AgentLaunch, "workspace"> & {
  /** The id of the item the session works on; the worktree and its branch are named after it. */
  item: string;
  /** The branch the worktree starts from. */
  base: string;
  prepareWorktree?: (path: string) => Promise<void>;
};

/** An agent session as the runner started it in a new worktree. */
export type StartedWorktreeAgent = StartedAgent & {
  worktree: { path: string; branch: string };
};

/** The coordinator of a run: an agent where the run works, which works the run's tasks. */
export type CoordinatorStart = {
  /** The run whose tasks this coordinator owns. */
  runId: string;
  /** The folder where the run works, the coordinator's working directory. */
  worktree: string;
  /** The agent, model and effort of the role `coordinator`; null leaves it to the runner. */
  agent: string | null;
  model: string | null;
  effort: string | null;
  /** The coordinator's first prompt, as it arrives. */
  brief: string;
};

/** A coordinator as the runner started it. */
export type StartedCoordinator = {
  /** The runner's id of the coordinator's session. */
  handle: string;
};

export interface Runner {
  /** Tells this runner's runs from those of another in the records of runs. */
  readonly name: string;
  /**
   * Creates the run and every task of the plan, and the worktree of a plan that asks for one.
   * Throws RunnerError when the runner refuses a step; what it created before stays.
   */
  create(plan: RunPlan): Promise<CreatedRun>;
  /** The branch `create` gives the worktree of a run whose first item has this id. */
  runBranch(item: string): string;
  /**
   * The newest run whose objective lists the item's id, with the item's tasks; null when the
   * runner holds none.
   */
  runOf(item: string): Promise<StoryRun | null>;
  /**
   * Whether the coordinator's session is closed, so nothing works the run's open tasks any more.
   * A session the runner no longer knows counts as closed.
   */
  coordinatorClosed(handle: string): Promise<boolean>;
  /** Every run whose objective lists the item's id, newest first, each with the item's tasks. */
  runsOf(item: string): Promise<StoryRun[]>;
  /** Every task of the run. Throws UnknownRunError when the runner does not know the run. */
  tasksOf(runId: string): Promise<RunTask[]>;
  /** Start of a worker dispatch, in milliseconds since the epoch. */
  dispatchStartedAt?(dispatchId: string): Promise<number>;
  /** Latest execution of each requested task that the runner can identify, keyed by task ID. */
  taskExecutions(
    runId: string,
    taskIds: string[],
  ): Promise<Map<string, TaskExecution>>;
  /**
   * The messages the user typed into the session of each requested task, keyed by task ID, read
   * live and kept nowhere: from the task's start up to the next task in the same session or the
   * session's end, without the runner's own text. A task whose session the runner cannot read,
   * or that no worker took, is unavailable with the reason.
   */
  userMessages(
    runId: string,
    taskIds: string[],
  ): Promise<Map<string, Measured<UserMessage[]>>>;
  /**
   * The runner's id of the agent session this process runs in, as a start answered it. Throws
   * RunnerError with the code `no_runner_session` when the process runs in none of the runner's
   * sessions.
   */
  ownSession(): string;
  /**
   * Adds the planned tasks to an existing run in the order of the plan, sent from the agent session
   * this process runs in; deps name keys of these tasks. Throws RunnerError when the runner refuses
   * a task or the process runs in no session (ownSession); the tasks created before it stay.
   */
  addTasks(runId: string, tasks: PlannedTask[]): Promise<CreatedTask[]>;
  /** The run's ready tasks, in the runner's order. Throws UnknownRunError for an unknown run. */
  readyTasks(runId: string): Promise<ReadyTask[]>;
  /**
   * Starts a worker on a ready task where the run works, from the agent session this process runs
   * in. Throws RunnerError when the runner refuses it or the process runs in no session.
   */
  startWorker(start: WorkerStart): Promise<void>;
  /**
   * Waits until a worker of the run finishes, fails, asks or is blocked, and takes that news and
   * any other that arrived with it, so the next wait answers newer news only. Resolves an empty
   * list when nothing arrived within the timeout. Throws RunnerError when the runner refuses.
   */
  waitForWorkers(runId: string, timeoutMs: number): Promise<WorkerEvent[]>;
  /**
   * Reports the task the agent session this process runs in holds as completed or failed. Throws
   * RunnerError when the runner refuses, the session holds no task, or the process runs in no
   * session.
   */
  finishTask(finish: TaskFinish): Promise<FinishedTask>;
  /**
   * Puts a question to the coordinator of the worker this process runs as; the answer reaches the
   * worker later as a message. Throws RunnerError when the runner refuses or the process runs in
   * no session.
   */
  askCoordinator(question: string): Promise<AskedQuestion>;
  /**
   * Answers a worker's question from the coordinator's own agent session; the asking worker gets
   * the answer as a message. Throws RunnerError when the runner refuses or the process runs in no
   * session.
   */
  answerQuestion(answer: QuestionAnswer): Promise<void>;
  /** Opens beside the running session, or in a separate tab when splitting is unavailable. */
  launchCompanion(
    launch: CompanionLaunch,
  ): Promise<StartedAgent & { beside: boolean }>;
  /** Starts an agent session. Throws RunnerError when the runner refuses it. */
  launchAgent(launch: AgentLaunch): Promise<StartedAgent>;
  /**
   * Creates a worktree and starts an agent session in it. Throws RunnerError when the runner
   * refuses a step; a worktree created before stays.
   */
  launchAgentInWorktree(
    launch: WorktreeAgentLaunch,
  ): Promise<StartedWorktreeAgent>;
  /**
   * The agents installed on this machine that this runner starts, by the names a launch and a
   * pipeline role take. Throws RunnerError when the runner refuses to say.
   */
  installedAgents(): Promise<string[]>;
  /** Tells a coordinator when to use the facade's wait command and how to wait for worker news. */
  coordinatorWait(waitCommand: string): string;
  /** Starts the coordinator of a created run. Throws RunnerError when the runner refuses it. */
  startCoordinator(start: CoordinatorStart): Promise<StartedCoordinator>;
  /** The agent the runner starts for a role that names none. */
  readonly defaultAgent: string;
}

/**
 * The task commands of a run, as coordinator and workers call them through `oxo run`. A runner
 * with a task graph of its own forwards them; for a runner that only supervises agents the shared
 * task graph answers them. Both pass the same contract tests.
 */
export type RunFacade = Pick<
  Runner,
  | "create"
  | "runOf"
  | "runsOf"
  | "tasksOf"
  | "addTasks"
  | "readyTasks"
  | "startWorker"
  | "waitForWorkers"
  | "finishTask"
  | "askCoordinator"
  | "answerQuestion"
>;

/** The runner refused a step and named the reason with a code of its own. */
export class RunnerError extends Error {
  /** The runner's own code for the refusal. */
  readonly code: string;

  constructor(code: string, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "RunnerError";
    this.code = code;
  }
}

/** The runner holds no run of the id a caller named. */
export class UnknownRunError extends RunnerError {
  constructor(code: string, message: string, options?: { cause?: unknown }) {
    super(code, message, options);
    this.name = "UnknownRunError";
  }
}
