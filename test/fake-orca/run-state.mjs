// The run state of the fake Orca CLI when FAKE_ORCA_STATE names a JSON file: runs, tasks with
// their statuses, active workers and the mailbox of each run, kept across calls the way Orca keeps
// them (docs/orca-facts.md, "Coordinator runs"). The contract tests of the run facade run on it.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

/** The answer of a command that changes or reads the run state; undefined for any other. */
export function statefulResult(path, command, option, stdin, terminalHandle) {
  const state = existsSync(path)
    ? JSON.parse(readFileSync(path, "utf8"))
    : { runs: [], workers: [], counter: 0 };
  const next = (prefix) => `${prefix}_${++state.counter}`;
  const runOf = (id) => state.runs.find((run) => run.id === id);
  const handler = handlers[command];
  if (handler === undefined) return undefined;
  const result = handler({ state, next, runOf, option, stdin, terminalHandle });
  writeFileSync(path, JSON.stringify(state));
  return result;
}

const notFound = (id) => ({ error: { code: "run_not_found", message: id } });

/** ready once every dep completed, pending while one is open or failed. */
function statusOf(run, task) {
  if (task.status !== null) return task.status;
  const done = task.deps.every(
    (dep) => run.tasks.find((other) => other.id === dep).status === "completed",
  );
  return done ? "ready" : "pending";
}

function listed(run, task) {
  return {
    id: task.id,
    status: statusOf(run, task),
    title: task.title,
    ...(task.deps.length > 0 ? { deps: JSON.stringify(task.deps) } : {}),
    ...(task.status === "dispatched" ? { assignee: task.assignee } : {}),
  };
}

const handlers = {
  "orchestration run-create": ({ state, next, option }) => {
    const id = next("run");
    state.runs.unshift({
      id,
      objective: option("objective"),
      tasks: [],
      mail: [],
    });
    return { runId: id };
  },
  "orchestration task-create": ({ next, runOf, option }) => {
    const run = runOf(option("run"));
    if (run === undefined) return notFound(option("run"));
    const task = {
      id: next("task"),
      title: option("task-title"),
      deps: JSON.parse(option("deps") ?? "[]"),
      status: null,
      assignee: null,
    };
    run.tasks.push(task);
    return { taskId: task.id, status: statusOf(run, task) };
  },
  "orchestration task-list": ({ runOf, option }) => {
    const run = runOf(option("run"));
    if (run === undefined) return notFound(option("run"));
    return { runId: run.id, tasks: run.tasks.map((task) => listed(run, task)) };
  },
  "orchestration run-list": ({ state }) => ({
    runs: state.runs.map(({ id, objective }) => ({ id, objective })),
  }),
  "orchestration worker-start": ({ state, next, runOf, option }) => {
    const run = runOf(option("run"));
    if (run === undefined) return notFound(option("run"));
    const task = run.tasks.find((candidate) => candidate.id === option("task"));
    if (statusOf(run, task) !== "ready") {
      return { error: { code: "task_not_ready", message: task.id } };
    }
    const dispatchId = next("dispatch");
    task.status = "dispatched";
    task.assignee = `term_worker_${task.id}`;
    state.workers.push({
      runId: run.id,
      taskId: task.id,
      dispatchId,
      dispatchStatus: "dispatched",
      agentTerminalHandle: task.assignee,
    });
    return {
      taskId: task.id,
      runId: run.id,
      dispatchId,
      terminal: task.assignee,
    };
  },
  "orchestration worker-list": ({ state }) => ({
    workers: state.workers,
    nextCursor: null,
  }),
  "orchestration send": ({
    state,
    next,
    runOf,
    option,
    stdin,
    terminalHandle,
  }) => {
    const worker = state.workers.find(
      (candidate) => candidate.dispatchId === option("dispatch-id"),
    );
    const run = runOf(worker.runId);
    const task = run.tasks.find(
      (candidate) => candidate.id === option("task-id"),
    );
    const outcome = option("outcome");
    task.status = outcome === "succeeded" ? "completed" : "failed";
    worker.dispatchStatus = task.status;
    const id = next("msg");
    run.mail.push({
      id,
      type: option("type"),
      from: terminalHandle,
      subject: option("subject"),
      body: stdin,
      payload: { taskId: task.id, dispatchId: worker.dispatchId, outcome },
      read: false,
    });
    return { message: { id } };
  },
  "orchestration check": ({ runOf, option }) => {
    const run = runOf(option("run"));
    if (run === undefined) return notFound(option("run"));
    const unread = run.mail.filter((message) => !message.read);
    for (const message of unread) message.read = true;
    return {
      messages: unread.map(({ read, ...message }) => message),
      timedOut: unread.length === 0,
    };
  },
};
