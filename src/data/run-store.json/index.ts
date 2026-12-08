import {
  mkdir,
  open,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import {
  type RunStore,
  RunStoreError,
  type StoredRun,
} from "../run-store.contract/index.ts";

// One JSON file per run, `<runId>.json`, in a folder outside the project's tracked files
// (docs/components.md, "run-store"). Coordinator and workers write from processes of their own, so
// every update holds a lock file `<runId>.lock` from read to save.

type JsonRunStoreSettings = {
  /** The folder of the run files; created on the first write. */
  dir: string;
};

/** How long an update waits for another process's lock before it reports it. */
const lockWaitMs = 10_000;
const lockRetryMs = 10;

export function createJsonRunStore({ dir }: JsonRunStoreSettings): RunStore {
  return {
    add: (run) => addRun(dir, run),
    read: (runId) => readRun(dir, runId),
    list: () => listRuns(dir),
    update: (runId, change) => updateRun(dir, runId, change),
  };
}

async function addRun(dir: string, run: StoredRun): Promise<void> {
  await mkdir(dir, { recursive: true });
  await withLock(dir, run.runId, async () => {
    if ((await readRun(dir, run.runId)) !== null) {
      throw new RunStoreError(
        `The run store ${dir} already holds the run ${run.runId}. Create the run under a new id.`,
      );
    }
    await save(dir, run);
  });
}

async function readRun(dir: string, runId: string): Promise<StoredRun | null> {
  const path = runFile(dir, runId);
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    if (isMissing(error)) return null;
    throw new RunStoreError(
      `Cannot read the run file ${path}: ${messageOf(error)}. Check that it is readable.`,
      { cause: error },
    );
  }
  try {
    return JSON.parse(text) as StoredRun;
  } catch (error) {
    throw new RunStoreError(
      `The run file ${path} holds no JSON: ${messageOf(error)}. Restore it or remove the run.`,
      { cause: error },
    );
  }
}

async function listRuns(dir: string): Promise<StoredRun[]> {
  let names: string[];
  try {
    names = await readdir(dir);
  } catch (error) {
    if (isMissing(error)) return [];
    throw error;
  }
  const runs: StoredRun[] = [];
  for (const name of names.filter((entry) => entry.endsWith(".json"))) {
    const runId = name.slice(0, -".json".length);
    // A worker can look itself up as soon as its session starts, before dispatch saves its ID.
    await waitForUnlock(lockFile(dir, runId));
    const run = await readRun(dir, runId);
    if (run !== null) runs.push(run);
  }
  return runs.sort((a, b) => b.created.localeCompare(a.created));
}

async function updateRun<T>(
  dir: string,
  runId: string,
  change: (
    run: StoredRun,
  ) => { run: StoredRun; result: T } | Promise<{ run: StoredRun; result: T }>,
): Promise<T> {
  return withLock(dir, runId, async () => {
    const run = await readRun(dir, runId);
    if (run === null) {
      throw new RunStoreError(
        `The run store ${dir} holds no run ${runId}. Name a run the task graph created.`,
      );
    }
    const changed = await change(run);
    await save(dir, changed.run);
    return changed.result;
  });
}

/** Writes beside the run file and renames, so a reader never sees half a run. */
async function save(dir: string, run: StoredRun): Promise<void> {
  const path = runFile(dir, run.runId);
  const draft = `${path}.${process.pid}.tmp`;
  await writeFile(draft, `${JSON.stringify(run, null, 2)}\n`);
  await rename(draft, path);
}

async function withLock<T>(
  dir: string,
  runId: string,
  act: () => Promise<T>,
): Promise<T> {
  const lock = lockFile(dir, runId);
  await takeLock(lock);
  try {
    return await act();
  } finally {
    await rm(lock, { force: true });
  }
}

async function takeLock(lock: string): Promise<void> {
  const deadline = Date.now() + lockWaitMs;
  for (;;) {
    try {
      await (await open(lock, "wx")).close();
      return;
    } catch (error) {
      if (!isExisting(error)) throw error;
    }
    await retryLock(lock, deadline);
  }
}

async function waitForUnlock(lock: string): Promise<void> {
  const deadline = Date.now() + lockWaitMs;
  for (;;) {
    try {
      await stat(lock);
    } catch (error) {
      if (isMissing(error)) return;
      throw error;
    }
    await retryLock(lock, deadline);
  }
}

async function retryLock(lock: string, deadline: number): Promise<void> {
  if (Date.now() > deadline) {
    throw new RunStoreError(
      `Another process has held the lock ${lock} for over ${lockWaitMs / 1000} s. Remove it once no oxo command of the run runs.`,
    );
  }
  await new Promise((resolve) => setTimeout(resolve, lockRetryMs));
}

function lockFile(dir: string, runId: string): string {
  return runFile(dir, runId).replace(/\.json$/, ".lock");
}

function runFile(dir: string, runId: string): string {
  if (!/^[\w-]+$/.test(runId)) {
    throw new RunStoreError(
      `The run id "${runId}" is not a run of the task graph, whose ids hold only letters, digits, _ and -.`,
    );
  }
  return join(dir, `${runId}.json`);
}

function isMissing(error: unknown): boolean {
  return codeOf(error) === "ENOENT";
}

function isExisting(error: unknown): boolean {
  return codeOf(error) === "EEXIST";
}

function codeOf(error: unknown): unknown {
  return error instanceof Error && "code" in error ? error.code : undefined;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
