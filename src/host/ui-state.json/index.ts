// UI state in files of the user's state folder, for a host without storage of its own: one JSON
// file per project folder, never in the project's repository (feature portable-views, "Decisions").
import { createHash } from "node:crypto";
import { mkdir, open, readFile, rename, rm, writeFile } from "node:fs/promises";
import { basename, isAbsolute, join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { name } from "../../cross-cutting/product.model/index.ts";
import {
  type JsonValue,
  type UiState,
  UiStateError,
} from "../ui-state.contract/index.ts";

/** Where the user's folders are: the platform, the home folder and the environment variables. */
export type UserFolders = {
  platform: string;
  home: string;
  env: Readonly<Record<string, string | undefined>>;
};

/** A project's file: its folder and its entries by name. */
type ProjectFile = { project: string; entries: Record<string, JsonValue> };

export function createFileUiState(folders: UserFolders): UiState {
  const folder = stateFolder(folders);
  return {
    place: `the UI state in ${folder}`,
    async get(project, entry) {
      const { entries } = await readProjectFile(
        fileOf(folder, project),
        project,
      );
      return Object.hasOwn(entries, entry)
        ? (entries[entry] as JsonValue)
        : null;
    },
    set(project, entry, value) {
      return replaceEntry(folder, project, entry, value);
    },
  };
}

/**
 * The folder where oxolotl's hooks report the agents' tool calls and a host follows them: the
 * state folder without `XDG_STATE_HOME`, because the host that follows may not see the variable
 * the agent's terminal sees (Orca starts its plugin worker with HOME, LANG and PATH only).
 */
export function activityFolder(folders: UserFolders): string {
  const { XDG_STATE_HOME: _, ...env } = folders.env;
  return join(stateFolder({ ...folders, env }), "activity");
}

/**
 * The state folder after the platform's convention: `$XDG_STATE_HOME/oxolotl`, else
 * `~/.local/state/oxolotl`; on macOS `~/Library/Application Support/oxolotl/state`, on Windows
 * `%LOCALAPPDATA%\oxolotl\state`.
 */
function stateFolder({ platform, home, env }: UserFolders): string {
  if (platform === "win32")
    return join(required(env, "LOCALAPPDATA"), name, "state");
  if (platform === "darwin")
    return join(home, "Library", "Application Support", name, "state");
  // XDG: an unset, empty or relative value counts as unset.
  const xdg = env.XDG_STATE_HOME;
  const base =
    xdg !== undefined && isAbsolute(xdg) ? xdg : join(home, ".local", "state");
  return join(base, name);
}

function required(env: UserFolders["env"], variable: string): string {
  const value = env[variable];
  if (value === undefined || value === "")
    throw new UiStateError(
      `The environment variable ${variable} is not set, so the UI state has no folder. Set it to the user's local application data folder.`,
    );
  return value;
}

/** The file of a project folder: its name, readable, and a hash of the whole path, unique. */
function fileOf(folder: string, project: string): string {
  const hash = createHash("sha256").update(project).digest("hex").slice(0, 16);
  return join(folder, `${basename(project) || "root"}-${hash}.json`);
}

async function readProjectFile(
  file: string,
  project: string,
): Promise<ProjectFile> {
  let text: string;
  try {
    text = await readFile(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT")
      return { project, entries: {} };
    throw new UiStateError(
      `The UI state in ${file} cannot be read: ${messageOf(error)}`,
      { cause: error },
    );
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw broken(file, messageOf(error));
  }
  if (!isRecord(parsed) || !isRecord(parsed.entries))
    throw broken(file, 'it must be an object with an object "entries"');
  if (parsed.project !== project)
    throw broken(
      file,
      `it belongs to ${JSON.stringify(parsed.project)}, not to ${project}`,
    );
  return { project, entries: parsed.entries as Record<string, JsonValue> };
}

/** Hold the project's lock from read to rename, including across host processes. */
async function replaceEntry(
  folder: string,
  project: string,
  entry: string,
  value: JsonValue,
): Promise<void> {
  const file = fileOf(folder, project);
  const lock = `${file}.lock`;
  try {
    await mkdir(folder, { recursive: true });
    await takeLock(lock);
    try {
      const { entries } = await readProjectFile(file, project);
      await writeProjectFile(file, {
        project,
        entries: { ...entries, [entry]: value },
      });
    } finally {
      await rm(lock);
    }
  } catch (error) {
    if (error instanceof UiStateError) throw error;
    throw new UiStateError(
      `The UI state could not be written to ${file}: ${messageOf(error)}. Check that the state folder is writable.`,
      { cause: error },
    );
  }
}

async function takeLock(lock: string): Promise<void> {
  const deadline = Date.now() + 10_000;
  for (;;) {
    try {
      await (await open(lock, "wx")).close();
      return;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
    if (Date.now() >= deadline)
      throw new UiStateError(
        `The UI state lock ${lock} is still held after 10 s. Remove it once no host is writing the project's state.`,
      );
    await setTimeout(10);
  }
}

/** Writes beside the file and renames, so readers always see a complete version. */
async function writeProjectFile(
  file: string,
  kept: ProjectFile,
): Promise<void> {
  const temporary = `${file}.tmp`;
  await writeFile(temporary, `${JSON.stringify(kept, null, 2)}\n`);
  await rename(temporary, file);
}

function broken(file: string, reason: string): UiStateError {
  return new UiStateError(
    `The UI state in ${file} is unusable: ${reason}. Delete the file to start the project's UI state anew.`,
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
