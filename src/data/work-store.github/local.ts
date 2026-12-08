import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { watch } from "node:fs";
import { readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  type StoreListener,
  WorkStoreError,
} from "../work-store.contract/index.ts";
import { object } from "./issue.ts";

const changeFile = "oxo-issue-changes";
const cacheFile = "oxo-issue-debts.json";
const cacheLifetimeMs = 60_000;
const cacheVersion = 1;

export function gitMetadataOf(projectDir: string): string {
  const result = spawnSync(
    "git",
    ["rev-parse", "--path-format=absolute", "--git-common-dir"],
    { cwd: projectDir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );
  const path = result.stdout?.trim();
  if (result.status !== 0 || !path)
    throw new WorkStoreError(
      `${projectDir}: cannot locate Git metadata. Run git rev-parse --git-common-dir in the project.`,
      { cause: result.error ?? result.stderr },
    );
  return path;
}

/**
 * Reports local writes at once and, every `intervalMs` unless 0, a remote change that
 * `latestChange` reveals; a full read of the tracker costs a request per related issue.
 */
export function watchIssues(
  folder: string,
  intervalMs: number,
  latestChange: () => Promise<string>,
  listener: StoreListener,
): () => void {
  const watcher = watch(folder, (_, entry) => {
    if (entry === changeFile) listener.changed();
  });
  watcher.unref();
  const stopPolling =
    intervalMs === 0
      ? () => {}
      : pollChanges(intervalMs, latestChange, listener.changed);
  const stop = () => {
    watcher.close();
    stopPolling();
  };
  watcher.on("error", () => {
    stop();
    listener.gone();
  });
  return stop;
}

function pollChanges(
  intervalMs: number,
  latestChange: () => Promise<string>,
  changed: () => void,
): () => void {
  // undefined before the first answer, null after a failed one.
  let last: string | null | undefined;
  let asking = false;
  const ask = async () => {
    if (asking) return;
    asking = true;
    try {
      // A failure is reported as a change: the reload that follows reads the tracker and shows why.
      const latest = await latestChange().catch((error: unknown) => {
        if (error instanceof WorkStoreError) return null;
        throw error;
      });
      if (last !== undefined && latest !== last) changed();
      last = latest;
    } finally {
      asking = false;
    }
  };
  void ask();
  const timer = setInterval(() => void ask(), intervalMs).unref();
  return () => clearInterval(timer);
}

export function announceIssueChange(folder: string): Promise<void> {
  return replaceFile(join(folder, changeFile), randomUUID());
}

/** Reinterpret a saved issue snapshot with the same parser as a live response. */
export async function readCachedIssues<Snapshot>(
  folder: string,
  repository: string,
  account: string,
  read: () => Promise<unknown[]>,
  decode: (issues: unknown[]) => Snapshot,
): Promise<Snapshot> {
  const path = join(folder, cacheFile);
  const revision = await readRevision(folder);
  const fetchedAt = Date.now();
  const cached = await readCache(path);
  if (
    object(cached) &&
    cached.version === cacheVersion &&
    cached.repository === repository &&
    cached.account === account &&
    cached.revision === revision &&
    typeof cached.fetchedAt === "number" &&
    cached.fetchedAt <= fetchedAt &&
    fetchedAt - cached.fetchedAt < cacheLifetimeMs &&
    Array.isArray(cached.issues)
  ) {
    try {
      return decode(cached.issues);
    } catch (error) {
      if (!(error instanceof WorkStoreError)) throw error;
    }
  }
  const issues = await read();
  const snapshot = decode(issues);
  if (revision === (await readRevision(folder)))
    await replaceFile(
      path,
      JSON.stringify({
        version: cacheVersion,
        repository,
        account,
        revision,
        fetchedAt,
        issues,
      }),
    );
  return snapshot;
}

async function readRevision(folder: string): Promise<string | null> {
  try {
    return await readFile(join(folder, changeFile), "utf8");
  } catch (error) {
    if (hasCode(error, "ENOENT")) return null;
    throw error;
  }
}

async function readCache(path: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if (
      error instanceof SyntaxError ||
      hasCode(error, "ENOENT") ||
      hasCode(error, "EACCES") ||
      hasCode(error, "EPERM")
    )
      return null;
    throw error;
  }
}

function hasCode(error: unknown, code: string): boolean {
  return error instanceof Error && "code" in error && error.code === code;
}

async function replaceFile(path: string, text: string): Promise<void> {
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, text, { mode: 0o600 });
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}
