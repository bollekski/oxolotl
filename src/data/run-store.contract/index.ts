// The runs of the task graph, for a runner that keeps none of its own: the tasks, the worker
// session of each started task and the news that waits for the run's coordinator, per run.

/** A task's end as its worker reported it, or as the task graph found it. */
export type StoredOutcome = {
  state: "completed" | "failed";
  summary: string;
  result: string;
};

export type StoredTask = {
  taskId: string;
  title: string;
  /** The worker's first prompt. */
  brief: string;
  /** Ids of the tasks of the run this one waits for. */
  deps: string[];
  /** The runner's id of the worker session that took the task; null until one did. */
  session: string | null;
  /** null while the task is open. */
  outcome: StoredOutcome | null;
  /** The worker's question that waits for the coordinator's answer; null when none does. */
  question: string | null;
  /** The pause of the worker session the coordinator last heard of, so it hears each once. */
  noticed: string | null;
};

/** News a worker left for the coordinator, until its wait takes it. */
export type StoredNews =
  | {
      kind: "finished" | "failed";
      taskId: string;
      summary: string;
      result: string;
    }
  | { kind: "asking"; taskId: string; questionId: string; question: string };

export type StoredRun = {
  runId: string;
  objective: string;
  /** When the run was created, as an ISO time; lists put the newest first. */
  created: string;
  worktree: { path: string; branch: string };
  tasks: StoredTask[];
  news: StoredNews[];
  /** How many questions the run's workers asked so far, for the id of the next. */
  questions: number;
};

export interface RunStore {
  /** Saves a new run. Throws RunStoreError when a run of its id exists or it cannot be written. */
  add(run: StoredRun): Promise<void>;
  /** The run of the id; null when the store holds none. */
  read(runId: string): Promise<StoredRun | null>;
  /** Every run, newest first. */
  list(): Promise<StoredRun[]>;
  /**
   * Reads the run, saves what change makes of it and answers its result, with no other change to
   * the run between read and save, even from another process. Throws RunStoreError when the store
   * holds no run of the id.
   */
  update<T>(
    runId: string,
    change: (
      run: StoredRun,
    ) => { run: StoredRun; result: T } | Promise<{ run: StoredRun; result: T }>,
  ): Promise<T>;
}

export class RunStoreError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "RunStoreError";
  }
}
