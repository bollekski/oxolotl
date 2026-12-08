// Agent activity in one folder of the user's, shared by the hooks that report and the hosts that
// follow: one JSON Lines file per terminal, each report a line appended to it. A follower watches
// the folder and reads what each file gained since it last looked.
import { type FSWatcher, watch } from "node:fs";
import { appendFile, mkdir, open, readdir, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import {
  type ActivityFollower,
  type AgentActivity,
  AgentActivityError,
  type ToolCall,
} from "../agent-activity.contract/index.ts";

/** A terminal's file not written for this long is gone when a follow begins: its agent has ended. */
const STALE_MS = 7 * 86_400_000;
const EXTENSION = ".jsonl";

export function createJsonlAgentActivity({
  folder,
}: {
  folder: string;
}): AgentActivity {
  return {
    report: (call) =>
      failingAs(`Cannot record a tool call in ${folder}`, () =>
        append(folder, call),
      ),
    follow: (follower) =>
      failingAs(`Cannot follow the agent activity in ${folder}`, () =>
        follow(folder, follower),
      ),
  };
}

async function append(folder: string, call: ToolCall): Promise<void> {
  await mkdir(folder, { recursive: true, mode: 0o700 });
  const file = join(folder, fileNameOf(call.terminal));
  await appendFile(file, `${JSON.stringify(call)}\n`, { mode: 0o600 });
}

async function follow(
  folder: string,
  follower: ActivityFollower,
): Promise<() => void> {
  await mkdir(folder, { recursive: true, mode: 0o700 });
  const offsets = await currentEnds(folder);
  const reads = new Map<string, Promise<void>>();
  const failed = (error: unknown) =>
    follower.failed(
      error instanceof AgentActivityError
        ? error
        : new AgentActivityError(
            `Cannot read the agent activity in ${folder}: ${messageOf(error)}`,
            { cause: error },
          ),
    );
  const readNews = (name: string) => {
    const previous = reads.get(name) ?? Promise.resolve();
    const next = previous
      .then(() => readAppended(folder, name, offsets, follower))
      .catch(failed)
      .finally(() => {
        if (reads.get(name) === next) reads.delete(name);
      });
    reads.set(name, next);
  };
  const watcher: FSWatcher = watch(folder, (_event, name) => {
    if (name === null) {
      for (const known of offsets.keys()) readNews(known);
    } else if (name.endsWith(EXTENSION)) readNews(name);
  });
  watcher.on("error", failed);
  // The follow holds no process open: its host decides how long it runs.
  watcher.unref();
  try {
    // Cover appends between taking the initial offsets and installing the watcher.
    for (const name of await readdir(folder)) {
      if (name.endsWith(EXTENSION)) readNews(name);
    }
  } catch (error) {
    watcher.close();
    throw error;
  }
  return () => watcher.close();
}

/** The size of every terminal's file, where a follow begins to read; drops the stale ones. */
async function currentEnds(folder: string): Promise<Map<string, number>> {
  const ends = new Map<string, number>();
  const now = Date.now();
  for (const name of await readdir(folder)) {
    if (!name.endsWith(EXTENSION)) continue;
    const file = join(folder, name);
    const { size, mtimeMs } = await stat(file);
    if (now - mtimeMs > STALE_MS) await rm(file, { force: true });
    else ends.set(name, size);
  }
  return ends;
}

/** Hands the follower every whole line `name` gained since `offsets` last saw it. */
async function readAppended(
  folder: string,
  name: string,
  offsets: Map<string, number>,
  follower: ActivityFollower,
): Promise<void> {
  const appended = await readFrom(join(folder, name), offsets.get(name) ?? 0);
  if (appended === null) {
    offsets.delete(name);
    return;
  }
  const end = appended.bytes.lastIndexOf(0x0a);
  if (end === -1) return;
  offsets.set(name, appended.offset + end + 1);
  const lines = appended.bytes.subarray(0, end).toString("utf8").split("\n");
  for (const line of lines) {
    try {
      follower.heard(parseCall(line, name));
    } catch (error) {
      if (!(error instanceof AgentActivityError)) throw error;
      follower.failed(error);
    }
  }
}

/** The bytes from `offset` on, from 0 when the file started anew; null when the file is gone. */
async function readFrom(
  file: string,
  offset: number,
): Promise<{ offset: number; bytes: Buffer } | null> {
  let handle: Awaited<ReturnType<typeof open>>;
  try {
    handle = await open(file, "r");
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
  try {
    const { size } = await handle.stat();
    const start = size < offset ? 0 : offset;
    const bytes = Buffer.alloc(size - start);
    const { bytesRead } = await handle.read(bytes, 0, bytes.length, start);
    return { offset: start, bytes: bytes.subarray(0, bytesRead) };
  } finally {
    await handle.close();
  }
}

function parseCall(line: string, name: string): ToolCall {
  let call: unknown;
  try {
    call = JSON.parse(line);
  } catch (error) {
    throw new AgentActivityError(
      `The activity file ${name} holds a line that is no JSON. Check the hook writing this file.`,
      { cause: error },
    );
  }
  if (
    typeof call !== "object" ||
    call === null ||
    !("terminal" in call) ||
    typeof call.terminal !== "string" ||
    !("input" in call)
  )
    throw new AgentActivityError(
      `The activity file ${name} holds a line without terminal and input. Check the hook writing this file.`,
    );
  return { terminal: call.terminal, input: call.input };
}

/** A terminal's file: its name made safe for any file system. */
function fileNameOf(terminal: string): string {
  return `${encodeURIComponent(terminal)}${EXTENSION}`;
}

function isMissing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** The result of `action`; a file system failure becomes the contract's error, named by `what`. */
async function failingAs<Result>(
  what: string,
  action: () => Promise<Result>,
): Promise<Result> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof AgentActivityError) throw error;
    if (error instanceof Error && "code" in error)
      throw new AgentActivityError(`${what}: ${error.message}`, {
        cause: error,
      });
    throw error;
  }
}
