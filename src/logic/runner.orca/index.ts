import { execFile } from "node:child_process";
import {
  type AgentChoices,
  type AgentLaunch,
  type AgentSkills,
  type CoordinatorStart,
  type CreatedRun,
  type CreatedTask,
  type Measured,
  type PlannedTask,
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
  UnknownRunError,
  type UserMessage,
  type WorktreeAgentLaunch,
} from "../runner.contract/index.ts";
import { executionOf, messagesOf } from "./task-execution.ts";

// Orca as the runner (ADR-0006). Calls and answers as measured in docs/orca-facts.md, "Run
// worktrees" and "Coordinator runs".

type OrcaRunnerSettings = {
  /** Orca's CLI: the shim `orca` in an Orca terminal, `orca-ide` beside process.execPath in the plugin worker. */
  cli: string;
  /** The git repository a run's worktree is made of. */
  repoDir: string;
};

/** One call of Orca's CLI with `--json`, stdin optional; resolves the `result` of its answer. */
type Orca = (args: string[], stdin?: string) => Promise<unknown>;

export function createOrcaRunner(settings: OrcaRunnerSettings): Runner {
  const orca = orcaCli(settings.cli);
  return {
    create: (plan) => createRun(orca, settings.repoDir, plan),
    launchAgent: (launch) => launchAgent(orca, launch),
    launchAgentInWorktree: (launch) =>
      launchAgentInWorktree(orca, settings.repoDir, launch),
    installedAgents: () => installedAgents(orca),
    startCoordinator: (start) => startCoordinator(orca, start),
    runOf: (item) => runOf(orca, item),
    runsOf: (item) => runsOf(orca, item),
    coordinatorClosed: (handle) => coordinatorClosed(orca, handle),
    tasksOf: (runId) => tasksOf(orca, runId),
    taskExecutions: (runId, taskIds) =>
      taskExecutions(orca, settings.repoDir, runId, taskIds),
    userMessages: (runId, taskIds) =>
      userMessages(orca, settings.repoDir, runId, taskIds),
    addTasks: (runId, from, tasks) => createTasks(orca, runId, from, tasks),
    // Orca sets it in every terminal it opens (docs/orca-facts.md, "Run worktrees").
    ownHandleInShell: '"$ORCA_TERMINAL_HANDLE"',
    defaultAgent,
    agentChoices,
    agentSkills,
    skillInvocation: (agent, skill) =>
      inSkillSyntax(agent ?? defaultAgent, `/${skill.replace(/^[/$]/, "")}`),
  };
}

/** The agent a role without one runs as (feature spec of the story run). */
const defaultAgent = "claude";

type OrcaAgent = AgentSkills & {
  skillAliases?: string[];
};

/** The agents oxolotl offers, keyed by their name in a pipeline. */
const orcaAgents: ReadonlyMap<string, OrcaAgent> = new Map([
  [
    "claude",
    {
      name: "claude",
      instructionsFile: "CLAUDE.md",
      projectFolders: [".claude/skills", ".agents/skills"],
      userFolders: [".claude/skills"],
      userPluginRoots: [".claude/plugins/cache/*"],
      skillAliases: ["claude-agent-teams"],
    },
  ],
  [
    "codex",
    {
      name: "codex",
      instructionsFile: null,
      projectFolders: [".agents/skills"],
      userFolders: [".agents/skills"],
      userPluginRoots: [".codex/plugins/cache/*"],
    },
  ],
  [
    "agy",
    {
      name: "antigravity",
      instructionsFile: null,
      projectFolders: [".agents/skills"],
      userFolders: [".gemini/config/skills"],
      userPluginRoots: [],
    },
  ],
]);

function agentSkills(agent: string): AgentSkills {
  const known =
    orcaAgents.get(agent) ??
    [...orcaAgents.values()].find(
      ({ name, skillAliases }) =>
        name === agent || skillAliases?.includes(agent),
    );
  if (known === undefined) {
    throw new RunnerError(
      "unknown_project_skill_folder",
      `Pipeline agent "${agent}" has no known project skills folder. Choose an agent supported by project setup in the pipeline's roles.`,
    );
  }
  return known;
}

/**
 * What the pipeline editor offers per agent, a fixed list for now: claude's aliases and model ids,
 * the models codex lists in its model cache (2026-11-30), and antigravity's model ids, which carry
 * the level, so agy takes no effort.
 */
const agentChoices: Readonly<Record<string, AgentChoices>> = {
  claude: {
    models: [
      "opus",
      "sonnet",
      "haiku",
      "claude-opus-5-5",
      "claude-sonnet-5-5",
      "claude-haiku-5-5",
      "claude-fable-5-2",
    ],
    efforts: ["low", "medium", "high", "xhigh", "max"],
  },
  codex: {
    models: [
      "gpt-6.2-sol",
      "gpt-6.2-astra",
      "gpt-6.1-terra",
      "gpt-6.1-sol",
      "gpt-6-astra",
      "gpt-6-sol",
      "gpt-6-luna",
      "gpt-5.6-sol",
      "gpt-5.6-terra",
      "gpt-5.6-luna",
    ],
    efforts: ["low", "medium", "high", "xhigh", "max", "ultra"],
  },
  agy: {
    models: ["gemini-3-pro-high", "gemini-3-pro-low", "gemini-3-flash"],
    efforts: null,
  },
};

/** codex calls a skill as `$skill`, every other agent as `/skill` (docs/orca-facts.md, "Launching agents"). */
function inSkillSyntax(agent: string, prompt: string): string {
  return agent === "codex" && prompt.startsWith("/")
    ? `$${prompt.slice(1)}`
    : prompt;
}

// The prompt goes as an argument and arrives literally (docs/orca-facts.md, "Launching agents").
async function launchAgent(
  orca: Orca,
  launch: AgentLaunch,
): Promise<StartedAgent> {
  const named = launch.agent ?? defaultAgent;
  const agent = orcaAgents.get(named)?.name ?? named;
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
    inSkillSyntax(agent, launch.prompt),
  ]);
  return { handle: stringAt(result, ["outcome", "handle"], "agent launch") };
}

async function launchAgentInWorktree(
  orca: Orca,
  repoDir: string,
  { item, base, ...agent }: WorktreeAgentLaunch,
): Promise<StartedWorktreeAgent> {
  const worktree = await createWorktree(orca, repoDir, "session", item, base);
  const started = await launchAgent(orca, {
    ...agent,
    workspace: worktree.path,
  });
  return { ...started, worktree };
}

/** Orca lists more agents than oxolotl starts (docs/orca-facts.md, "Launching agents"). */
async function installedAgents(orca: Orca): Promise<string[]> {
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
  return [...orcaAgents]
    .filter(([, { name }]) => listed.has(name))
    .map(([name]) => name);
}

// The coordinator's brief names tasks, not their briefs, so it stays far below the argument limit.
async function startCoordinator(
  orca: Orca,
  { runId, worktree, brief, ...role }: CoordinatorStart,
): Promise<StartedCoordinator> {
  const coordinator = await launchAgent(orca, {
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
    `${purpose}/${item}`,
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
async function coordinatorClosed(orca: Orca, handle: string): Promise<boolean> {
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
      return true;
    }
    throw error;
  }
  return !booleanAt(result, ["terminal", "connected"], command);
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
  checkout: string,
  runId: string,
  taskIds: string[],
): Promise<Map<string, TaskExecution>> {
  const executions = new Map<string, TaskExecution>();
  for (const [taskId, dispatchId] of await dispatchesOf(orca, runId, taskIds)) {
    const details = await workerDetails(orca, dispatchId);
    executions.set(
      taskId,
      await executionOf(details, { taskId, dispatchId, checkout }),
    );
  }
  return executions;
}

async function userMessages(
  orca: Orca,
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
        : await messagesOf(await workerDetails(orca, dispatchId), {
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
    const next = valueAt(result, ["nextCursor"]);
    if (next === undefined || next === null) break;
    cursor = stringAt(result, ["nextCursor"], command);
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
      if (lists(stringAt(run, ["objective"], command), item)) {
        yield stringAt(run, ["id"], command);
      }
    }
    cursor = nextCursorOf(result);
  } while (cursor !== null);
}

/** Whether the ids before the objective's colon include the item's. */
function lists(objective: string, item: string): boolean {
  const end = objective.indexOf(": ");
  return end !== -1 && objective.slice(0, end).split(" ").includes(item);
}

/** The cursor of the next page; absent or null on the last page. */
function nextCursorOf(result: unknown): string | null {
  const next = isRecord(result) ? result.nextCursor : undefined;
  if (next === undefined || next === null) return null;
  if (typeof next !== "string") {
    throw new Error(
      "orca orchestration run-list answered a nextCursor that is no string. Its answer changed; measure it again for docs/orca-facts.md.",
    );
  }
  return next;
}

function runTaskOf(task: unknown, command: string): RunTask {
  const status = stringAt(task, ["status"], command);
  return {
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

function orcaCli(cli: string): Orca {
  return (args, stdin) =>
    new Promise((resolve, reject) => {
      const child = execFile(
        cli,
        [...args, "--json"],
        {
          env: withoutTerminalHandle(process.env),
          maxBuffer: 16 * 1024 * 1024,
        },
        (error, stdout, stderr) => {
          try {
            resolve(resultOf(cli, args, error, stdout, stderr));
          } catch (failure) {
            reject(failure);
          }
        },
      );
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
