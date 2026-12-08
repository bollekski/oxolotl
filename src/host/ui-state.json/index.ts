// UI state in files of the user's state folder, for a host without storage of its own: one JSON
// file per project folder, never in the project's repository (feature portable-views, "Decisions").
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { basename, isAbsolute, join } from "node:path";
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
  /** The write each file waits for, so no change overwrites another with what it read before. */
  const writes = new Map<string, Promise<unknown>>();
  return {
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
      const file = fileOf(folder, project);
      const next = (writes.get(file) ?? Promise.resolve()).then(async () => {
        const kept = await readProjectFile(file, project);
        kept.entries[entry] = value;
        await writeProjectFile(folder, file, kept);
      });
      writes.set(
        file,
        next.catch(() => {}),
      );
      return next;
    },
  };
}

/**
 * The state folder after the platform's convention: `$XDG_STATE_HOME/oxolotl`, else
 * `~/.local/state/oxolotl`; on macOS `~/Library/Application Support/oxolotl/state`, on Windows
 * `%LOCALAPPDATA%\oxolotl\state`.
 */
export function stateFolder({ platform, home, env }: UserFolders): string {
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

/** Writes beside the file and renames, so a crash leaves the old file or the new one whole. */
async function writeProjectFile(
  folder: string,
  file: string,
  kept: ProjectFile,
): Promise<void> {
  try {
    await mkdir(folder, { recursive: true });
    const temporary = `${file}.${process.pid}.tmp`;
    await writeFile(temporary, `${JSON.stringify(kept, null, 2)}\n`);
    await rename(temporary, file);
  } catch (error) {
    throw new UiStateError(
      `The UI state could not be written to ${file}: ${messageOf(error)}`,
      { cause: error },
    );
  }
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
