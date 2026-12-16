import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { name } from "../../cross-cutting/product.model/index.ts";
import {
  commandHooks,
  mergeGates,
  ProjectSettingsError,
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
    return { ...plan, commands: commandHooks(plan.commands, message) };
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

export function createRunHooks(
  project: string,
  settings: RunHooks["settings"],
): RunHooks {
  return {
    settings,
    head: async (folder) => (await git(folder, ["rev-parse", "HEAD"])).trim(),
    warn: (message) => process.emitWarning(message),
    async start(folder, event, commands) {
      try {
        const dir = await actionDir(project, event.run);
        await mkdir(dir, { recursive: true });
        const key = transitionKey(event);
        for (const [index, { command }] of commands.entries()) {
          const path = join(dir, `${event.event}-${key}-${index}`);
          await launchOnce(path, folder, event, command);
        }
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

const worker = fileURLToPath(
  new URL(
    import.meta.url.endsWith(".ts") ? "./hook-worker.ts" : "./hook-worker.js",
    import.meta.url,
  ),
);

async function launchOnce(
  path: string,
  folder: string,
  event: HookEvent,
  command: string,
) {
  // One claim per configured action and transition, including concurrent retries.
  try {
    await mkdir(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") return;
    throw error;
  }
  const entry = { event, action: { command } };
  // Until the worker runs, this process stands for the action: if it dies, the action shows aborted.
  await publish(path, { ...entry, pid: process.pid });
  let pid: number | undefined;
  try {
    const child = spawn(process.execPath, [worker, path], {
      cwd: folder,
      detached: true,
      stdio: "ignore",
      env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
    });
    await once(child, "spawn");
    child.unref();
    pid = child.pid;
  } catch (error) {
    if (!isSystemError(error)) throw error;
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

async function publish(path: string, entry: object) {
  const temp = join(path, "pending");
  await writeFile(temp, JSON.stringify(entry));
  await rename(temp, join(path, "action.json"));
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

async function actionAt(path: string): Promise<HookAction[]> {
  const entry = await readOptional(join(path, "action.json"));
  if (entry === undefined) return [];
  const { pid, ...action } = entry;
  if (action.status === "failed") return [action];
  const file = join(path, "result.json");
  const result = await readOptional(file);
  if (result !== undefined) return [{ ...action, ...result }];
  const running = alive(pid);
  // A worker may have published and exited between the read and the process check.
  if (!running) {
    const final = await readOptional(file);
    if (final !== undefined) return [{ ...action, ...final }];
  }
  return [
    running
      ? { ...action, status: "running" }
      : {
          ...action,
          status: "aborted",
          reason:
            "Unknown result. The agent's sandbox may have stopped the process. Check its permissions.",
        },
  ];
}

export async function actionsOf(
  project: string,
  run: string,
): Promise<HookAction[]> {
  const dir = await actionDir(project, run);
  let names: string[];
  try {
    names = await readdir(dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  return (
    await Promise.all(names.map((file) => actionAt(join(dir, file))))
  ).flat();
}
