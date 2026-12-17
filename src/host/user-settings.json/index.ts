// The user's settings in one JSON file of the user's config folder, for a host without settings of
// its own (feature portable-views, "Decisions"). The file is read on every call, so an edit
// counts at once.
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  mkdir,
  readFile,
  realpath,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { promisify } from "node:util";
import { name } from "../../cross-cutting/product.model/index.ts";
import {
  type RunSettings,
  type UserSettings,
  UserSettingsError,
} from "../user-settings.contract/index.ts";

/** Where the user's folders are: the platform, the home folder and the environment variables. */
export type UserFolders = {
  platform: string;
  home: string;
  env: Readonly<Record<string, string | undefined>>;
};

export function createFileUserSettings(
  folders: UserFolders,
): UserSettings & { file: string } {
  const file = join(configDir(folders), "settings.json");
  return {
    file,
    async update(changes) {
      const settings = await readSettings(file);
      await mkdir(dirname(file), { recursive: true });
      await replaceFile(
        await linkTarget(file),
        `${JSON.stringify({ ...settings, ...changes }, null, 2)}\n`,
      );
    },
    async get(key) {
      const settings = await readSettings(file);
      return Object.hasOwn(settings, key) ? settings[key] : undefined;
    },
  };
}

/** Where `file` leads, so a linked settings file stays a link; `file` itself while it is missing. */
async function linkTarget(file: string): Promise<string> {
  try {
    return await realpath(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return file;
    throw error;
  }
}

/** Writes beside `file` under a name of its own, so a leftover of a crash blocks no later save. */
async function replaceFile(file: string, text: string): Promise<void> {
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, text, { mode: 0o600 });
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}

/**
 * The settings file after the platform's convention: `$XDG_CONFIG_HOME/oxolotl/settings.json`,
 * else `~/.config/oxolotl/settings.json`; on macOS `~/Library/Application Support/oxolotl/settings.json`,
 * on Windows `%APPDATA%\oxolotl\settings.json`.
 */
function configDir({ platform, home, env }: UserFolders): string {
  if (platform === "win32") return join(required(env, "APPDATA"), name);
  if (platform === "darwin")
    return join(home, "Library", "Application Support", name);
  // XDG: an unset, empty or relative value counts as unset.
  const xdg = env.XDG_CONFIG_HOME;
  const base =
    xdg !== undefined && isAbsolute(xdg) ? xdg : join(home, ".config");
  return join(base, name);
}

function required(env: UserFolders["env"], variable: string): string {
  const value = env[variable];
  if (value === undefined || value === "")
    throw new UserSettingsError(
      `The environment variable ${variable} is not set, so the user's settings have no file. Set it to the user's application data folder.`,
    );
  return value;
}

/** The settings of the file; none while the user has not created it. */
async function readSettings(file: string): Promise<Record<string, unknown>> {
  let text: string;
  try {
    text = await readFile(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw new UserSettingsError(
      `The settings in ${file} cannot be read: ${messageOf(error)}. Check read access and retry.`,
      { cause: error },
    );
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw unusable(file, messageOf(error));
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed))
    throw unusable(file, "it must hold one JSON object of settings by name");
  return parsed as Record<string, unknown>;
}

function unusable(file: string, reason: string): UserSettingsError {
  return new UserSettingsError(
    `The settings in ${file} are unusable: ${reason}. Correct the file.`,
  );
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Shared by all hosts, including those with their own preferences. */
export function userModelsFile(): string {
  return join(
    configDir({
      platform: process.platform,
      home: homedir(),
      env: process.env,
    }),
    "models.json",
  );
}

/**
 * One preference per project in `runs.json` of the config folder, shared by the hosts and the
 * command line. The folder is the one without `XDG_CONFIG_HOME`, because a host may not see the
 * variable the terminal sees (Orca starts its plugin worker with HOME, LANG and PATH only).
 */
export function createRunSettings(
  folders: UserFolders = {
    platform: process.platform,
    home: homedir(),
    env: process.env,
  },
): RunSettings {
  const { XDG_CONFIG_HOME: _, ...env } = folders.env;
  async function read(projectDir: string) {
    const file = join(configDir({ ...folders, env }), "runs.json");
    const project = await projectKeyOf(projectDir);
    const values = await readSettings(file);
    const value = values[project];
    if (value !== undefined && typeof value !== "boolean")
      throw unusable(
        file,
        `set the worktree value for ${project} to true or false`,
      );
    return { file, project, values, worktree: value ?? true };
  }
  return {
    async worktree(projectDir) {
      return (await read(projectDir)).worktree;
    },
    async saveWorktree(projectDir, value) {
      const { file, project, values } = await read(projectDir);
      try {
        await mkdir(dirname(file), { recursive: true });
        await replaceFile(
          await linkTarget(file),
          `${JSON.stringify({ ...values, [project]: value }, null, 2)}\n`,
        );
      } catch (error) {
        throw new UserSettingsError(
          `Cannot save ${file}: ${messageOf(error)}. Check write access and retry.`,
          { cause: error },
        );
      }
    },
  };
}

const exec = promisify(execFile);

/** The git folder a project shares with all its worktrees; the folder itself outside a repository. */
async function projectKeyOf(projectDir: string): Promise<string> {
  try {
    const { stdout } = await exec(
      "git",
      [
        "-C",
        projectDir,
        "rev-parse",
        "--path-format=absolute",
        "--git-common-dir",
      ],
      { env: { ...process.env, LC_ALL: "C" } },
    );
    return stdout.trim();
  } catch (error) {
    if (messageOf(error).includes("not a git repository")) return projectDir;
    throw new UserSettingsError(
      `Cannot find the project of ${projectDir} for its run settings: ${messageOf(error)}. Check the folder and the git on PATH.`,
      { cause: error },
    );
  }
}
