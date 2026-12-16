import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { once } from "node:events";
import {
  link,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { name } from "../../cross-cutting/product.model/index.ts";
import {
  defaultHookTimeout,
  hookInstruction,
  mergeGates,
  ProjectSettingsError,
  type RunHook,
  runHooks,
} from "../project-settings.contract/index.ts";
import {
  type HookAction,
  type HookEvent,
  type HookPlan,
  RunCheckoutError,
  type RunHooks,
} from "../run-checkouts.contract/index.ts";
import { git } from "./git.ts";

export function readPlan(value: string, run: string, fix: string): HookPlan {
  const message = `Invalid hooks in the record of run ${run}. ${fix}`;
  try {
    const plan = JSON.parse(value);
    if (
      !plan ||
      ![plan.folder, plan.branch, plan.base, plan.lastItem].every(
        (field) => typeof field === "string" && field.length > 0,
      ) ||
      !mergeGates.includes(plan.merge) ||
      !Array.isArray(plan.commands)
    )
      throw new RunCheckoutError(message);
    return { ...plan, commands: runHooks(plan.commands, message) };
  } catch (cause) {
    if (cause instanceof SyntaxError || cause instanceof ProjectSettingsError)
      throw new RunCheckoutError(message, { cause });
    throw cause;
  }
}

const digest = (text: string) =>
  createHash("sha256").update(text).digest("hex");
async function actionDir(project: string, run: string) {
  const common = (
    await git(project, [
      "rev-parse",
      "--path-format=absolute",
      "--git-common-dir",
    ])
  ).trim();
  return join(common, name, "actions", digest(run));
}

function transitionKey(event: HookEvent) {
  switch (event.event) {
    case "item.ended":
      return digest(event.item);
    case "step.started":
    case "step.ended":
      return digest(JSON.stringify([event.item, event.step]));
    case "feature.completed":
      return digest(event.feature);
    case "user.needed":
      return randomUUID();
    default:
      return "";
  }
}

/** The host entry point for a detached agent action, with its runner arguments. */
export type AgentHookWorker = { script: string; args: string[] };

export function createRunHooks(
  project: string,
  settings: RunHooks["settings"],
  agentWorker?: AgentHookWorker,
): RunHooks {
  return {
    settings,
    async duringStart(run, start) {
      const dir = await actionDir(project, run);
      const barrier = join(dir, "starting");
      await mkdir(dir, { recursive: true });
      await writeFile(barrier, JSON.stringify(process.pid), { flag: "wx" });
      try {
        return await start();
      } finally {
        await rm(barrier);
      }
    },
    head: async (folder) => (await git(folder, ["rev-parse", "HEAD"])).trim(),
    warn: (message) => process.emitWarning(message),
    async start(folder, event, hooks) {
      try {
        const dir = await actionDir(project, event.run);
        await mkdir(dir, { recursive: true });
        const key = transitionKey(event);
        const waiting = hooks.filter((hook) => hook.wait === true);
        if (waiting.length)
          await startBatch(dir, key, folder, event, waiting, agentWorker);
        for (const [index, hook] of hooks.entries())
          if (!hook.wait)
            await launchOnce(
              join(dir, `${event.event}-${key}-${index}`),
              folder,
              event,
              hook,
              agentWorker,
            );
      } catch (error) {
        // The transition has happened already: a hook only reacts and never changes its outcome.
        if (!(error instanceof RunCheckoutError) && !isSystemError(error))
          throw error;
        process.emitWarning(
          `The hooks on ${event.event} of run ${event.run} did not all start: ${error.message}. Check that the Git directory is writable.`,
        );
      }
    },
  };
}

const isSystemError = (error: unknown): error is NodeJS.ErrnoException =>
  error instanceof Error && "code" in error;

function workerFile(name: string) {
  const extension = import.meta.url.endsWith(".ts") ? "ts" : "js";
  return fileURLToPath(new URL(`./${name}.${extension}`, import.meta.url));
}

async function startDetached(
  script: string,
  path: string,
  folder: string,
  args: string[] = [],
) {
  const child = spawn(process.execPath, [script, path, ...args], {
    cwd: folder,
    detached: true,
    stdio: "ignore",
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
  });
  await once(child, "spawn");
  child.unref();
  if (child.pid === undefined)
    throw new RunCheckoutError(
      `No process ID for ${script} in ${path}. Check the saved hook action.`,
    );
  return child.pid;
}

/** One claim per transition and action, including concurrent retries. */
async function claim(path: string) {
  try {
    await mkdir(path);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") return false;
    throw error;
  }
}

async function startBatch(
  dir: string,
  key: string,
  folder: string,
  event: HookEvent,
  waiting: RunHook[],
  agentWorker: AgentHookWorker | undefined,
) {
  const batch = join(dir, `batch-${event.event}-${key}.json`);
  const entry = { event, key, waiting, agentWorker, pid: process.pid };
  if (!(await publishOnce(batch, entry))) return;
  let pid: number;
  try {
    pid = await startDetached(workerFile("hook-batch"), batch, folder);
  } catch (error) {
    if (!(error instanceof RunCheckoutError) && !isSystemError(error))
      throw error;
    for (const [index, hook] of waiting.entries()) {
      const path = waitingPath(dir, event, key, index);
      await mkdir(path);
      await publish(path, {
        event,
        action: hookInstruction(hook),
        status: "failed",
        exitCode: null,
        output: error.message,
      });
    }
    await writeFile(`${batch}.done`, "");
    return;
  }
  await publishFile(batch, { ...entry, pid });
}

/** Publishes a complete record only if the destination does not exist. */
async function publishOnce(file: string, entry: object) {
  const temp = `${file}.${randomUUID()}.tmp`;
  await writeFile(temp, JSON.stringify(entry), { flag: "wx" });
  try {
    await link(temp, file);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") return false;
    throw error;
  } finally {
    await rm(temp);
  }
}

function waitingPath(
  dir: string,
  event: HookEvent,
  key: string,
  index: number,
) {
  return join(dir, `${event.event}-${key}-wait-${index}`);
}

export async function runWaitingActions(
  dir: string,
  event: HookEvent,
  key: string,
  hooks: RunHook[],
  agentWorker: AgentHookWorker | undefined,
) {
  for (const [index, hook] of hooks.entries()) {
    const path = waitingPath(dir, event, key, index);
    const started = performance.now();
    await launchOnce(path, process.cwd(), event, hook, agentWorker);
    const timeout = hook.timeout ?? defaultHookTimeout;
    while ((await actionAt(path))?.status === "running") {
      const remaining = timeout * 1000 - (performance.now() - started);
      if (remaining <= 0) {
        await writeFile(join(path, "wait-exceeded"), "");
        break;
      }
      await pause(Math.min(remaining, 100));
    }
  }
}

async function launchOnce(
  path: string,
  folder: string,
  event: HookEvent,
  hook: RunHook,
  agentWorker: AgentHookWorker | undefined,
) {
  if (!(await claim(path))) return;
  const entry = { event, action: hookInstruction(hook) };
  // Until the worker runs, this process stands for the action: if it dies, the action shows aborted.
  await publish(path, { ...entry, pid: process.pid });
  let pid: number;
  try {
    const worker =
      "command" in hook
        ? { script: workerFile("hook-worker"), args: [] }
        : agentWorker;
    if (worker === undefined)
      throw new RunCheckoutError(
        "No agent runner is available. Start the run from a host with a runner.",
      );
    pid = await startDetached(worker.script, path, folder, worker.args);
  } catch (error) {
    if (!(error instanceof RunCheckoutError) && !isSystemError(error))
      throw error;
    await publish(path, {
      ...entry,
      status: "failed",
      exitCode: null,
      output: error.message,
    });
    return;
  }
  await publish(path, { ...entry, pid });
}

function publish(path: string, entry: object) {
  return publishFile(join(path, "action.json"), entry);
}

async function publishFile(file: string, entry: object) {
  const temp = `${file}.tmp`;
  await writeFile(temp, JSON.stringify(entry));
  await rename(temp, file);
}

async function exists(path: string) {
  try {
    await readFile(path);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}

async function readOptional(path: string) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw new RunCheckoutError(
      `Cannot read ${path}. Check the saved hook action.`,
      { cause: error },
    );
  }
}

function alive(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException;
    // EPERM: another user's process took the number, since a worker runs as the user of oxo.
    if (code === "ESRCH" || code === "EPERM") return false;
    throw error;
  }
}

async function actionAt(path: string): Promise<HookAction | undefined> {
  const entry = await readOptional(join(path, "action.json"));
  if (entry === undefined) return;
  const { pid, ...action } = entry;
  if (action.status === "failed") return action;
  if (await exists(join(path, "wait-exceeded")))
    return { ...action, status: "wait_exceeded" };
  const file = join(path, "result.json");
  const result = await readOptional(file);
  if (result !== undefined) return { ...action, ...result };
  const running = alive(pid);
  // A worker may have published and exited between the read and the process check.
  if (!running) {
    const final = await readOptional(file);
    if (final !== undefined) return { ...action, ...final };
  }
  return running
    ? { ...action, status: "running" }
    : {
        ...action,
        status: "aborted",
        reason:
          "Unknown result. The agent's sandbox may have stopped the process. Check its permissions.",
      };
}

type AgentResult =
  | { status: "succeeded" }
  | { status: "failed"; exitCode: null; output: string }
  | { status: "aborted"; reason: string };

export async function readAgentAction(path: string) {
  const entry: { event: HookEvent; action: HookAction["action"] } | undefined =
    await readOptional(join(path, "action.json"));
  if (
    !entry?.action ||
    typeof entry.action !== "object" ||
    !("agent" in entry.action)
  )
    throw new RunCheckoutError(
      `No agent hook at ${path}. Use the result command in the hook's prompt.`,
    );
  return { event: entry.event, action: entry.action };
}

export function agentHookReported(path: string) {
  return exists(join(path, "result.json"));
}

export async function saveAgentResult(path: string, result: AgentResult) {
  // A repeated report or the session closing alongside a report leaves the first result in place.
  await publishOnce(join(path, "result.json"), result);
}

export async function reportAgentHook(
  project: string,
  run: string,
  id: string,
  failure: string | undefined,
) {
  if (
    !/^[a-z]+\.[a-z]+-(?:[a-f0-9]{64}|[a-f0-9-]{36})?-(?:wait-)?\d+$/.test(id)
  )
    throw new RunCheckoutError(
      `Invalid hook action ${id}. Use the result command in the hook's prompt.`,
    );
  const path = join(await actionDir(project, run), id);
  await readAgentAction(path);
  await saveAgentResult(
    path,
    failure === undefined
      ? { status: "succeeded" }
      : { status: "failed", exitCode: null, output: failure },
  );
}

async function actionFiles(dir: string) {
  try {
    return await readdir(dir, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw new RunCheckoutError(
      `Cannot list ${dir}. Check the saved hook actions.`,
      { cause: error },
    );
  }
}

/** The saved actions in the order they started. */
export async function actionsOf(
  project: string,
  run: string,
): Promise<HookAction[]> {
  const dir = await actionDir(project, run);
  const files = (await actionFiles(dir)).filter((file) => file.isDirectory());
  const saved = await Promise.all(
    files.map(async ({ name }) => {
      const path = join(dir, name);
      return {
        claimed: (await stat(path)).birthtimeMs,
        action: await actionAt(path),
      };
    }),
  );
  return saved
    .sort((a, b) => a.claimed - b.claimed)
    .flatMap(({ action }) => action ?? []);
}

async function hooksPending(dir: string) {
  const starting = await readOptional(join(dir, "starting"));
  if (starting !== undefined && alive(starting)) return true;
  for (const file of await actionFiles(dir)) {
    if (
      !file.isFile() ||
      !file.name.startsWith("batch-") ||
      !file.name.endsWith(".json")
    )
      continue;
    const batch = join(dir, file.name);
    if (await exists(`${batch}.done`)) continue;
    const owner = await readBatchOwner(batch);
    if (alive(owner)) return true;
    // The launcher may have handed over ownership and exited since the read.
    const current = await readBatchOwner(batch);
    if (current !== owner && alive(current)) return true;
  }
  return false;
}

async function readBatchOwner(file: string): Promise<number> {
  const entry = await readOptional(file);
  if (!Number.isSafeInteger(entry?.pid) || entry.pid <= 0)
    throw new RunCheckoutError(
      `Invalid owner in ${file}. Check the saved hook batch.`,
    );
  return entry.pid;
}

/** True when all waiting actions have settled; a call can use less time than a hook's own limit. */
export async function waitForHooks(
  project: string,
  run: string,
  milliseconds: number,
) {
  const dir = await actionDir(project, run);
  const start = performance.now();
  while (await hooksPending(dir)) {
    const remaining = milliseconds - (performance.now() - start);
    if (remaining <= 0) return false;
    await pause(Math.min(remaining, 100));
  }
  return true;
}
