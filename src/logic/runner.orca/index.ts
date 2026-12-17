import { execFile } from "node:child_process";
import type { AgentCatalog } from "../agent-catalog.contract/index.ts";
import {
  type AgentLaunch,
  type AskedQuestion,
  type CompanionLaunch,
  type CoordinatorStart,
  type CreatedRun,
  type CreatedTask,
  type FinishedTask,
  type Measured,
  objectiveLists,
  type PlannedTask,
  type QuestionAnswer,
  type ReadyTask,
  type Runner,
  RunnerError,
  type RunPlan,
  type RunTask,
  type RunTaskState,
  type StartedAgent,
  type StartedCoordinator,
  type StartedWorktreeAgent,
  type StoryRun,
  type TaskExecution,
  type TaskFinish,
  UnknownRunError,
  type UserMessage,
  unavailableSession,
  type WorkerEvent,
  type WorkerStart,
  type WorktreeAgentLaunch,
} from "../runner.contract/index.ts";
import { executionOf, messagesOf } from "./task-execution.ts";
import { timestamp } from "./usage-record.ts";

export {
  createOrcaSessionObservation,
  type OrcaObservedWorker,
} from "./session-observation.ts";

// Orca as the runner (ADR-0006). Calls and answers as measured in docs/orca-facts.md, "Run
// worktrees" and "Coordinator runs".

type OrcaRunnerSettings = {
  /** Orca's CLI: the shim `orca` in an Orca terminal, `orca-ide` beside process.execPath in the plugin worker. */
  cli: string;
  /** The git repository a run's worktree is made of. */
  repoDir: string;
  /** What oxolotl knows of the agents Orca starts. */
  agents: AgentCatalog;
};

/** One call of Orca's CLI with `--json`, stdin optional; resolves the `result` of its answer. */
type Orca = (args: string[], stdin?: string) => Promise<unknown>;

export function createOrcaRunner(settings: OrcaRunnerSettings): Runner {
  const orca = orcaCli(settings.cli, "unattested");
  const own = orcaCli(settings.cli, "own-terminal");
  const { agents } = settings;
  return {
    name: "orca",
    create: (plan) => createRun(orca, settings.repoDir, plan),
    runBranch: (item) => worktreeBranch("run", item),
    launchCompanion: (launch) => launchCompanion(orca, agents, launch),
    launchAgent: (launch) => launchAgent(orca, agents, launch),
    launchAgentInWorktree: (launch) =>
      launchAgentInWorktree(orca, agents, settings.repoDir, launch),
    installedAgents: () => installedAgents(orca, agents),
    coordinatorWait: (waitCommand) =>
      `When the current item has no more ready tasks and workers are still running, end your turn. A notification of worker news starts your next turn. On that notification, run \`${waitCommand} --timeout 10\` and act on its events. If it returns no events, end your turn again: an earlier wait may already have read the news the notification announced.`,
    startCoordinator: (start) => startCoordinator(orca, agents, start),
    runOf: (item) => runOf(orca, item),
    runsOf: (item) => runsOf(orca, item),
    coordinatorClosed: async (handle) =>
      (await connectedTerminal(orca, handle)) === null,
    tasksOf: (runId) => tasksOf(orca, runId),
    async dispatchStartedAt(id) {
      const details = await workerDetails(orca, id);
      const start = timestamp(valueAt(details, ["dispatch", "dispatchedAt"]));
      if (start === undefined)
        throw new RunnerError(
          "invalid-dispatch-start",
          `worker-show for ${id} lacks a valid dispatch.dispatchedAt. Check the worker in Orca.`,
        );
      return start;
    },
    taskExecutions: (runId, taskIds) =>
      taskExecutions(orca, agents, settings.repoDir, runId, taskIds),
    userMessages: (runId, taskIds) =>
      userMessages(orca, agents, settings.repoDir, runId, taskIds),
    ownSession,
    addTasks: async (runId, tasks) =>
      createTasks(own, runId, ownSession(), tasks),
    readyTasks: (runId) => readyTasks(orca, runId),
    startWorker: (start) => startWorker(own, agents, start),
    waitForWorkers: (runId, timeoutMs) => waitForWorkers(own, runId, timeoutMs),
    finishTask: (finish) => finishTask(orca, own, finish),
    askCoordinator: (question) => askCoordinator(own, question),
    answerQuestion: (answer) => answerQuestion(own, answer),
    defaultAgent,
  };
}

/** The agent a role without one runs as (feature spec of the story run). */
const defaultAgent = "claude";

/** The catalog's agents Orca starts, by their names in a pipeline. */
const startedAgents = ["claude", "codex", "agy"];

async function launchCompanion(
  orca: Orca,
  agents: AgentCatalog,
  launch: CompanionLaunch,
) {
  const terminal = await connectedTerminal(orca, launch.session);
  const identity = valueAt(terminal, ["agentIdentity"]);
  if (typeof identity !== "string" || !identity)
    throw unavailableSession(launch.session);
  const agent = agents.agentSkills(launch.agent ?? identity).name;
  const command = companionCommand(agent, launch);
  const prompt = agents.inSkillSyntax(agent, launch.prompt);
  try {
    const result = await orca([
      "terminal",
      "split",
      "--terminal",
      launch.session,
      "--direction",
      "vertical",
      "--command",
      // A split opens in the watched terminal's worktree (docs/orca-facts.md, "Companion split").
      `cd ${shellWord(launch.workspace)} && ${command} ${shellWord(prompt)}`,
    ]);
    return {
      handle: stringAt(result, ["split", "handle"], "terminal split"),
      beside: true,
    };
  } catch (error) {
    // Any other failure, such as a timeout, can still start a pane: no second launch.
    if (!lacksCommand(error)) throw error;
  }
  const started = await launchAgent(orca, agents, {
    ...launch,
    agent,
  });
  return { ...started, beside: false };
}

/** Orca's CLI knows no such command (docs/orca-facts.md, "Companion split"). */
function lacksCommand(error: unknown): boolean {
  return (
    error instanceof RunnerError &&
    error.code === "invalid_argument" &&
    error.message.includes("Unknown command")
  );
}

function companionCommand(
  agent: string,
  { model, effort }: CompanionLaunch,
): string {
  const codex = agent === "codex";
  const interactive = agent === "antigravity";
  const words = [interactive ? "agy" : agent];
  if (model !== null) words.push(codex ? "-m" : "--model", shellWord(model));
  if (effort !== null) {
    if (codex)
      words.push(
        "-c",
        shellWord(`model_reasoning_effort=${JSON.stringify(effort)}`),
      );
    else words.push("--effort", shellWord(effort));
  }
  if (interactive) words.push("-i");
  return words.join(" ");
}

function shellWord(value: string): string {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

// The prompt goes as an argument and arrives literally (docs/orca-facts.md, "Launching agents").
async function launchAgent(
  orca: Orca,
  agents: AgentCatalog,
  launch: AgentLaunch,
): Promise<StartedAgent> {
  const agent = orcaAgentOf(agents, launch.agent ?? defaultAgent);
  const result = await orca([
    "agent",
    "launch",
    "--surface",
    "terminal",
    "--worktree",
    `path:${launch.workspace}`,
    "--agent",
    agent,
    ...optional("--model", launch.model),
    ...optional("--effort", launch.effort),
    "--prompt",
    agents.inSkillSyntax(agent, launch.prompt),
  ]);
  return { handle: stringAt(result, ["outcome", "handle"], "agent launch") };
}

async function launchAgentInWorktree(
  orca: Orca,
  agents: AgentCatalog,
  repoDir: string,
  { item, base, prepareWorktree, ...agent }: WorktreeAgentLaunch,
): Promise<StartedWorktreeAgent> {
  const worktree = await createWorktree(orca, repoDir, "session", item, base);
  await prepareWorktree?.(worktree.path);
  const started = await launchAgent(orca, agents, {
    ...agent,
    workspace: worktree.path,
  });
  return { ...started, worktree };
}

/** Orca lists more agents than oxolotl starts (docs/orca-facts.md, "Launching agents"). */
async function installedAgents(
  orca: Orca,
  agents: AgentCatalog,
): Promise<string[]> {
  const command = "agent installed";
  const result = await orca(["agent", "installed"]).catch((error: unknown) => {
    if (!(error instanceof OrcaCliError)) throw error;
    throw new RunnerError("agent_discovery_unavailable", error.message, {
      cause: error,
    });
  });
  const listed = new Set(
    arrayAt(result, "agents", command).map((agent) =>
      stringAt(agent, ["id"], command),
    ),
  );
  return startedAgents.filter((name) =>
    listed.has(agents.agentSkills(name).name),
  );
}

// The coordinator's brief names tasks, not their briefs, so it stays far below the argument limit.
async function startCoordinator(
  orca: Orca,
  agents: AgentCatalog,
  { runId, worktree, brief, ...role }: CoordinatorStart,
): Promise<StartedCoordinator> {
  const coordinator = await launchAgent(orca, agents, {
    ...role,
    workspace: worktree,
    prompt: brief,
  });
  try {
    await orca([
      "orchestration",
      "run-use",
      "--id",
      runId,
      "--from",
      coordinator.handle,
    ]);
  } catch (bindingError) {
    await closeUnboundCoordinator(orca, coordinator.handle, bindingError);
    throw bindingError;
  }
  return coordinator;
}

async function closeUnboundCoordinator(
  orca: Orca,
  handle: string,
  bindingError: unknown,
): Promise<void> {
  try {
    await orca(["terminal", "close", "--terminal", handle]);
  } catch (closeError) {
    throw new RunnerError(
      "coordinator_close_failed",
      `Could not bind the run coordinator: ${bindingError}. Could not close terminal ${handle}: ${closeError}. Close it in Orca before restarting the run.`,
      { cause: new AggregateError([bindingError, closeError]) },
    );
  }
}

/** The option with its value, or nothing when the role leaves it to Orca. */
function optional(option: string, value: string | null): string[] {
  return value === null ? [] : [option, value];
}

async function createRun(
  orca: Orca,
  repoDir: string,
  plan: RunPlan,
): Promise<CreatedRun> {
  const [first] = plan.items;
  const worktree =
    plan.place.kind === "worktree"
      ? await createWorktree(orca, repoDir, "run", first, plan.place.base)
      : { path: plan.place.path, branch: plan.place.branch };
  const sender = await openSender(orca, worktree.path, first);
  try {
    return { ...(await createPlan(orca, plan, sender)), worktree };
  } finally {
    await closeSender(orca, sender);
  }
}

// run-create and task-create need a terminal as sender; a plain terminal where the run works is
// the identity that creates the plan before any coordinator reads it. Orca shows it as a tab, and
// no option hides it (docs/orca-facts.md, "Coordinator runs").
async function openSender(
  orca: Orca,
  worktreePath: string,
  title: string,
): Promise<string> {
  return stringAt(
    await orca([
      "terminal",
      "create",
      "--worktree",
      `path:${worktreePath}`,
      "--title",
      title,
    ]),
    ["terminal", "handle"],
    "terminal create",
  );
}

async function createPlan(
  orca: Orca,
  plan: RunPlan,
  sender: string,
): Promise<Pick<CreatedRun, "runId" | "tasks">> {
  const runId = stringAt(
    await orca([
      "orchestration",
      "run-create",
      "--objective",
      plan.objective,
      "--from",
      sender,
    ]),
    ["runId"],
    "orchestration run-create",
  );
  return { runId, tasks: await createTasks(orca, runId, sender, plan.tasks) };
}

/**
 * The coordinator takes the run over from its own terminal, so the sender is done once the plan
 * exists or failed; left open, it stays an empty tab named after the run's first item. A close
 * Orca refuses leaves that tab where the user sees it; it neither undoes the plan nor hides why
 * the plan failed.
 */
async function closeSender(orca: Orca, sender: string): Promise<void> {
  try {
    await orca(["terminal", "close", "--terminal", sender]);
  } catch (error) {
    if (!(error instanceof RunnerError)) throw error;
  }
}

const worktreeBranch = (purpose: "run" | "session", item: string): string =>
  `${purpose}/${item}`;

/** A worktree for a run or a session on a branch named after the item it works on first. */
async function createWorktree(
  orca: Orca,
  repoDir: string,
  purpose: "run" | "session",
  item: string,
  base: string,
): Promise<CreatedRun["worktree"]> {
  await orca(["repo", "add", "--path", repoDir]);
  const result = await orca([
    "worktree",
    "create",
    "--repo",
    `path:${repoDir}`,
    "--name",
    `${purpose}-${item.replaceAll("/", "-")}`,
    "--branch",
    worktreeBranch(purpose, item),
    "--base-branch",
    base,
    "--no-parent",
    "--setup",
    "skip",
  ]);
  const command = "worktree create";
  return {
    path: stringAt(result, ["worktree", "path"], command),
    branch: stringAt(result, ["worktree", "branch"], command).replace(
      /^refs\/heads\//,
      "",
    ),
  };
}

async function createTasks(
  orca: Orca,
  runId: string,
  sender: string,
  planned: PlannedTask[],
): Promise<CreatedTask[]> {
  const created: CreatedTask[] = [];
  for (const task of planned) {
    const deps = task.deps.map((key) => taskIdOf(created, key, task));
    // The brief goes through stdin: with its refs it can outgrow the limit of one argument.
    const result = await orca(
      [
        "orchestration",
        "task-create",
        "--run",
        runId,
        "--from",
        sender,
        "--task-title",
        task.title,
        "--spec-file",
        "-",
        ...(deps.length > 0 ? ["--deps", JSON.stringify(deps)] : []),
      ],
      task.brief,
    );
    created.push({
      key: task.key,
      taskId: stringAt(result, ["taskId"], "orchestration task-create"),
    });
  }
  return created;
}

/** Runs are listed newest first (docs/orca-facts.md, "Coordinator runs"). */
async function runOf(orca: Orca, item: string): Promise<StoryRun | null> {
  const runId = await newestRunIdOf(orca, item);
  return runId === null ? null : storyRun(orca, runId, item);
}

async function runsOf(orca: Orca, item: string): Promise<StoryRun[]> {
  const runs: StoryRun[] = [];
  for (const runId of await runIdsOf(orca, item))
    runs.push(await storyRun(orca, runId, item));
  return runs;
}

async function storyRun(
  orca: Orca,
  runId: string,
  item: string,
): Promise<StoryRun> {
  const tasks = (await tasksOf(orca, runId)).filter((task) =>
    task.title.startsWith(`${item} `),
  );
  return { runId, tasks };
}

/** A closed tab leaves the terminal unconnected (docs/orca-facts.md, "Agent states"). */
async function connectedTerminal(orca: Orca, handle: string): Promise<unknown> {
  const command = "terminal show";
  let result: unknown;
  try {
    result = await orca(["terminal", "show", "--terminal", handle]);
  } catch (error) {
    // A handle from before an Orca restart; its terminal is gone.
    if (
      error instanceof RunnerError &&
      error.code === "terminal_handle_stale"
    ) {
      return null;
    }
    throw error;
  }
  return booleanAt(result, ["terminal", "connected"], command)
    ? valueAt(result, ["terminal"])
    : null;
}

/**
 * Orca sets the handle of its terminal in every process it starts there (docs/orca-facts.md,
 * "Plugin CLI in an agent's terminal").
 */
function ownSession(): string {
  const handle = process.env.ORCA_TERMINAL_HANDLE;
  if (handle === undefined || handle === "") {
    throw new RunnerError(
      "no_runner_session",
      "This command runs in no runner session: ORCA_TERMINAL_HANDLE is not set, so Orca cannot tell which agent session sends it. Run it in the Orca terminal of the run's coordinator or worker.",
    );
  }
  return handle;
}

async function readyTasks(orca: Orca, runId: string): Promise<ReadyTask[]> {
  const command = "orchestration task-list";
  const result = await orca(["orchestration", "task-list", "--run", runId]);
  return arrayAt(result, "tasks", command)
    .filter((task) => stringAt(task, ["status"], command) === "ready")
    .map((task) => ({
      taskId: stringAt(task, ["id"], command),
      title: stringAt(task, ["title"], command),
    }));
}

// `--worktree current` is the coordinator's worktree, where the run works (docs/orca-facts.md,
// "Run worktrees"); Orca hands the worker the task's spec.
async function startWorker(
  own: Orca,
  agents: AgentCatalog,
  { runId, taskId, agent, model, effort }: WorkerStart,
): Promise<void> {
  const command = "orchestration worker-start";
  const result = await own([
    "orchestration",
    "worker-start",
    "--from",
    ownSession(),
    "--run",
    runId,
    "--task",
    taskId,
    "--worktree",
    "current",
    "--agent",
    orcaAgentOf(agents, agent ?? defaultAgent),
    ...optional("--model", model),
    ...optional("--effort", effort),
  ]);
  const started = stringAt(result, ["taskId"], command);
  if (started !== taskId) {
    throw new Error(
      `orca ${command} for ${taskId} answered the task ${started}. Its answer changed; measure it again for docs/orca-facts.md.`,
    );
  }
}

/** Orca's id of an agent the catalog names; any other name goes to Orca as it is. */
function orcaAgentOf(agents: AgentCatalog, named: string): string {
  return startedAgents.includes(named) ? agents.agentSkills(named).name : named;
}

/** The message types that wake the coordinator's wait (docs/orca-facts.md, "Coordinator runs"). */
const workerNews = "worker_done,question,escalation";

// A consuming check takes the whole batch, so the next wait answers newer mail only. Orca takes
// it from the coordinator's own terminal only and refuses `--terminal run:<id>`
// (docs/orca-facts.md, "Coordinator runs").
async function waitForWorkers(
  own: Orca,
  runId: string,
  timeoutMs: number,
): Promise<WorkerEvent[]> {
  const command = "orchestration check";
  const coordinator = ownSession();
  const deadline = performance.now() + timeoutMs;
  let remaining = timeoutMs;
  while (remaining > 0) {
    const result = await own([
      "orchestration",
      "check",
      "--run",
      runId,
      "--terminal",
      coordinator,
      "--wait",
      "--types",
      workerNews,
      "--timeout-ms",
      String(remaining),
    ]);
    const messages = arrayAt(result, "messages", command);
    if (messages.length === 0) return [];
    const events = messages.flatMap((message) =>
      workerEventOf(message, command),
    );
    if (events.length > 0) return events;
    remaining = Math.ceil(deadline - performance.now());
  }
  return [];
}

/** The news a message of the run's mailbox carries; none for other mail, such as a status. */
function workerEventOf(message: unknown, command: string): WorkerEvent[] {
  const type = stringAt(message, ["type"], command);
  if (type !== "worker_done" && type !== "question" && type !== "escalation")
    return [];
  const payload = payloadOf(message, command);
  const taskId = valueAt(payload, ["taskId"]);
  const body = textAt(message, "body");
  switch (type) {
    case "worker_done": {
      const outcome = stringAt(payload, ["outcome"], command);
      const kind = outcome === "succeeded" ? "finished" : "failed";
      if (outcome !== "succeeded" && outcome !== "failed") {
        throw new Error(
          `orca ${command} answered a worker_done with the outcome "${outcome}". Its answer changed; measure it again for docs/orca-facts.md.`,
        );
      }
      return [
        {
          kind,
          taskId: stringAt(payload, ["taskId"], command),
          summary: stringAt(message, ["subject"], command),
          result: body,
        },
      ];
    }
    case "question":
      return [
        {
          kind: "asking",
          taskId: typeof taskId === "string" ? taskId : null,
          questionId: stringAt(message, ["id"], command),
          question: stringAt(message, ["body"], command),
        },
      ];
    case "escalation":
      return [
        {
          kind: "blocked",
          taskId: typeof taskId === "string" ? taskId : null,
          summary: stringAt(message, ["subject"], command),
          reason: body,
        },
      ];
  }
}

/** The payload of a message, which Orca may give as an object or as a JSON string. */
function payloadOf(message: unknown, command: string): unknown {
  const payload = valueAt(message, ["payload"]);
  if (typeof payload !== "string") return payload ?? {};
  try {
    return JSON.parse(payload);
  } catch (error) {
    throw new Error(
      `orca ${command} answered a payload that is no JSON: ${payload}. Its answer changed; measure it again for docs/orca-facts.md.`,
      { cause: error },
    );
  }
}

/** A text field of a message that Orca leaves out when it is empty. */
function textAt(message: unknown, key: string): string {
  const value = valueAt(message, [key]);
  return typeof value === "string" ? value : "";
}

// A worker_done completes the task only from the worker's own terminal, the task's assignee
// (`orchestration send --help`), and names the task's dispatch. The worker's spec is written before
// Orca names run and task, so the active worker of this terminal names them (docs/orca-facts.md,
// "Workers of a run").
async function finishTask(
  orca: Orca,
  own: Orca,
  { outcome, summary, result }: TaskFinish,
): Promise<FinishedTask> {
  const from = ownSession();
  const { runId, taskId, dispatchId } = await dispatchHeldBy(orca, from);
  await own(
    [
      "orchestration",
      "send",
      "--from",
      from,
      "--type",
      "worker_done",
      "--subject",
      summary,
      "--body-file",
      "-",
      "--task-id",
      taskId,
      "--dispatch-id",
      dispatchId,
      "--outcome",
      outcome === "completed" ? "succeeded" : "failed",
    ],
    result,
  );
  return { runId, taskId };
}

async function dispatchHeldBy(
  orca: Orca,
  terminal: string,
): Promise<FinishedTask & { dispatchId: string }> {
  const command = "orchestration worker-list";
  let cursor: string | null = null;
  do {
    const result = await orca([
      "orchestration",
      "worker-list",
      "--terminal-state",
      "active",
      "--full",
      ...(cursor === null ? [] : ["--cursor", cursor]),
    ]);
    const held = arrayAt(result, "workers", command).find(
      (worker) =>
        valueAt(worker, ["agentTerminalHandle"]) === terminal &&
        valueAt(worker, ["dispatchStatus"]) === "dispatched",
    );
    if (held !== undefined)
      return {
        runId: stringAt(held, ["runId"], command),
        taskId: stringAt(held, ["taskId"], command),
        dispatchId: stringAt(held, ["dispatchId"], command),
      };
    cursor = nextCursorOf(result, command);
  } while (cursor !== null);
  throw new RunnerError(
    "no_held_task",
    `The session ${terminal} holds no task of a run, so it has none to finish. Run this command in the session of the worker that holds the task.`,
  );
}

// From a worker, ask returns at once; Orca wakes the worker with the answer as mail
// (`orchestration ask --help`).
async function askCoordinator(
  own: Orca,
  question: string,
): Promise<AskedQuestion> {
  const result = await own([
    "orchestration",
    "ask",
    "--from",
    ownSession(),
    "--question",
    question,
  ]);
  return {
    questionId: stringAt(result, ["messageId"], "orchestration ask"),
  };
}

// A reply to the question's message wakes the asking worker with the answer (docs/orca-facts.md,
// "Coordinator runs").
async function answerQuestion(
  own: Orca,
  { runId, questionId, answer }: QuestionAnswer,
): Promise<void> {
  await own(
    [
      "orchestration",
      "reply",
      "--from",
      ownSession(),
      "--id",
      questionId,
      "--run",
      runId,
      "--body-file",
      "-",
    ],
    answer,
  );
}

async function tasksOf(orca: Orca, runId: string): Promise<RunTask[]> {
  const command = "orchestration task-list";
  const result = await orca(["orchestration", "task-list", "--run", runId]);
  return arrayAt(result, "tasks", command).map((task) =>
    runTaskOf(task, command),
  );
}

async function taskExecutions(
  orca: Orca,
  agents: AgentCatalog,
  checkout: string,
  runId: string,
  taskIds: string[],
): Promise<Map<string, TaskExecution>> {
  const executions = new Map<string, TaskExecution>();
  for (const [taskId, dispatchId] of await dispatchesOf(orca, runId, taskIds)) {
    const details = await workerDetails(orca, dispatchId);
    executions.set(
      taskId,
      await executionOf(agents, details, { taskId, dispatchId, checkout }),
    );
  }
  return executions;
}

async function userMessages(
  orca: Orca,
  agents: AgentCatalog,
  checkout: string,
  runId: string,
  taskIds: string[],
): Promise<Map<string, Measured<UserMessage[]>>> {
  const dispatches = await dispatchesOf(orca, runId, taskIds);
  const messages = new Map<string, Measured<UserMessage[]>>();
  for (const taskId of taskIds) {
    const dispatchId = dispatches.get(taskId);
    messages.set(
      taskId,
      dispatchId === undefined
        ? { unavailable: "no worker took the task" }
        : await messagesOf(agents, await workerDetails(orca, dispatchId), {
            taskId,
            dispatchId,
            checkout,
          }),
    );
  }
  return messages;
}

/** The dispatch of each requested task that has one, keyed by task ID. */
async function dispatchesOf(
  orca: Orca,
  runId: string,
  taskIds: string[],
): Promise<Map<string, string>> {
  const command = "orchestration worker-list";
  const remaining = new Set(taskIds);
  const found = new Map<string, string>();
  let cursor: string | null = null;
  while (remaining.size !== 0) {
    const result = await orca([
      "orchestration",
      "worker-list",
      "--run",
      runId,
      "--full",
      ...(cursor === null ? [] : ["--cursor", cursor]),
    ]);
    for (const worker of arrayAt(result, "workers", command)) {
      const taskId = valueAt(worker, ["taskId"]);
      if (typeof taskId !== "string" || !remaining.delete(taskId)) continue;
      found.set(taskId, stringAt(worker, ["dispatchId"], command));
    }
    cursor = nextCursorOf(result, command);
    if (cursor === null) break;
  }
  return found;
}

function workerDetails(orca: Orca, dispatchId: string): Promise<unknown> {
  return orca([
    "orchestration",
    "worker-show",
    "--dispatch",
    dispatchId,
    "--full",
  ]);
}

async function newestRunIdOf(orca: Orca, item: string): Promise<string | null> {
  for await (const runId of runIdsListing(orca, item)) return runId;
  return null;
}

async function runIdsOf(orca: Orca, item: string): Promise<string[]> {
  const runIds: string[] = [];
  for await (const runId of runIdsListing(orca, item)) runIds.push(runId);
  return runIds;
}

/** The ids of the runs whose objective lists the item, newest first, page by page. */
async function* runIdsListing(
  orca: Orca,
  item: string,
): AsyncGenerator<string> {
  const command = "orchestration run-list";
  let cursor: string | null = null;
  do {
    const result = await orca([
      "orchestration",
      "run-list",
      // The concise list cuts the objective, which would hide the later ids of a run.
      "--full",
      "--limit",
      "50",
      ...(cursor === null ? [] : ["--cursor", cursor]),
    ]);
    for (const run of arrayAt(result, "runs", command)) {
      if (objectiveLists(stringAt(run, ["objective"], command), item)) {
        yield stringAt(run, ["id"], command);
      }
    }
    cursor = nextCursorOf(result, command);
  } while (cursor !== null);
}

/** The cursor of the next page; absent or null on the last page. */
function nextCursorOf(result: unknown, command: string): string | null {
  const next = isRecord(result) ? result.nextCursor : undefined;
  if (next === undefined || next === null) return null;
  if (typeof next !== "string") {
    throw new Error(
      `orca ${command} answered a nextCursor that is no string. Its answer changed; measure it again for docs/orca-facts.md.`,
    );
  }
  return next;
}

function runTaskOf(task: unknown, command: string): RunTask {
  const status = stringAt(task, ["status"], command);
  const dispatchId = valueAt(task, ["dispatchId"]);
  return {
    ...(status === "dispatched" && typeof dispatchId === "string"
      ? { dispatchId }
      : {}),
    taskId: stringAt(task, ["id"], command),
    title: stringAt(task, ["title"], command),
    state: runTaskStateOf(status, command),
    // A dispatched task names the terminal it went to as `assignee` (docs/orca-facts.md,
    // "Coordinator runs"); only while dispatched does a worker hold it.
    worker:
      status === "dispatched" ? stringAt(task, ["assignee"], command) : null,
  };
}

/** Statuses as measured in docs/orca-facts.md ("task-list statuses seen"). */
function runTaskStateOf(status: string, command: string): RunTaskState {
  if (status === "completed" || status === "failed") return status;
  if (
    status === "pending" ||
    status === "ready" ||
    status === "dispatched" ||
    status === "blocked"
  ) {
    return "open";
  }
  throw new Error(
    `orca ${command} answered the task status "${status}", which docs/orca-facts.md does not list. Its answer changed; measure it again for docs/orca-facts.md.`,
  );
}

function taskIdOf(
  created: CreatedTask[],
  key: string,
  task: PlannedTask,
): string {
  const dep = created.find((candidate) => candidate.key === key);
  if (dep === undefined) {
    throw new Error(
      `The task ${task.key} waits for ${key}, which the plan does not create before it. Order the plan so every dep comes first.`,
    );
  }
  return dep.taskId;
}

/**
 * Orca's CLI, either attested as the terminal this process runs in, or unattested, so that a
 * `--from` may name another terminal.
 */
function orcaCli(cli: string, identity: "own-terminal" | "unattested"): Orca {
  return (args, stdin) =>
    new Promise((resolve, reject) => {
      let stdinError: Error | undefined;
      const child = execFile(
        cli,
        [...args, "--json"],
        {
          env:
            identity === "own-terminal"
              ? process.env
              : withoutTerminalHandle(process.env),
          maxBuffer: 16 * 1024 * 1024,
        },
        (error, stdout, stderr) => {
          try {
            const result = resultOf(cli, args, error, stdout, stderr);
            if (stdinError !== undefined) {
              throw new OrcaCliError(
                `Could not send input to orca ${commandOf(args)}: ${stdinError.message}. Check Orca's receipt before retrying.`,
                { cause: stdinError },
              );
            }
            resolve(result);
          } catch (failure) {
            reject(failure);
          }
        },
      );
      child.stdin?.on("error", (error) => {
        stdinError = error;
      });
      child.stdin?.end(stdin);
    });
}

// Inside an Orca terminal Orca attests every call as that terminal and refuses `--from` with
// another handle (consumer_fenced, docs/orca-facts.md, "Run worktrees").
function withoutTerminalHandle(
  environment: NodeJS.ProcessEnv,
): NodeJS.ProcessEnv {
  const { ORCA_TERMINAL_HANDLE: _, ...rest } = environment;
  return rest;
}

class OrcaCliError extends Error {}

function resultOf(
  cli: string,
  args: string[],
  error: (Error & { code?: unknown }) | null,
  stdout: string,
  stderr: string,
): unknown {
  const command = commandOf(args);
  if (error !== null && error.code === "ENOENT") {
    throw new OrcaCliError(
      `Orca's CLI ${cli} was not found. Run the command in an Orca terminal, where ${cli} is on PATH.`,
      { cause: error },
    );
  }
  const answer = parsed(stdout);
  if (isRecord(answer) && answer.ok === true) return answer.result;
  if (
    isRecord(answer) &&
    isRecord(answer.error) &&
    typeof answer.error.code === "string"
  ) {
    const code = answer.error.code;
    const refusal = code === "run_not_found" ? UnknownRunError : RunnerError;
    throw new refusal(
      code,
      `orca ${command} failed with ${code}: ${String(answer.error.message)}`,
    );
  }
  throw new OrcaCliError(
    `orca ${command} answered no JSON result${error === null ? "" : ` (${error.message})`}: ${stderr.trim() || stdout.trim()}. Check that ${cli} is Orca's CLI.`,
  );
}

function parsed(stdout: string): unknown {
  try {
    return JSON.parse(stdout);
  } catch {
    return null;
  }
}

/** The command words of the arguments, such as `orchestration run-create`. */
function commandOf(args: string[]): string {
  const firstOption = args.findIndex((arg) => arg.startsWith("--"));
  return args
    .slice(0, firstOption === -1 ? args.length : firstOption)
    .join(" ");
}

function stringAt(result: unknown, path: string[], command: string): string {
  const value = valueAt(result, path);
  if (typeof value !== "string") throw missing(path, command);
  return value;
}

function booleanAt(result: unknown, path: string[], command: string): boolean {
  const value = valueAt(result, path);
  if (typeof value !== "boolean") throw missing(path, command);
  return value;
}

function valueAt(result: unknown, path: string[]): unknown {
  return path.reduce<unknown>(
    (node, key) => (isRecord(node) ? node[key] : undefined),
    result,
  );
}

function missing(path: string[], command: string): Error {
  return new Error(
    `orca ${command} answered without result.${path.join(".")}. Its answer changed; measure it again for docs/orca-facts.md.`,
  );
}

function arrayAt(result: unknown, key: string, command: string): unknown[] {
  const value = isRecord(result) ? result[key] : undefined;
  if (!Array.isArray(value)) {
    throw new Error(
      `orca ${command} answered without result.${key}. Its answer changed; measure it again for docs/orca-facts.md.`,
    );
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
