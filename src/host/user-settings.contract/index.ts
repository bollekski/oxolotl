// The settings the user gives oxolotl outside any project, such as the default agent, each agent's
// model and effort, and the prompts of the capture buttons and of a single session.

export interface UserSettings {
  /** The value the user set under `key`, as they wrote it; undefined while they set none. */
  get(key: string): Promise<unknown>;
  /** The file the settings lie in; absent on a host that shows them in its own settings. */
  readonly file?: string;
  /** Saves `changes` by key and keeps every other setting. */
  update(changes: Readonly<Record<string, string>>): Promise<void>;
}

/** The user's settings cannot be read; `message` names where and why. */
export class UserSettingsError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "UserSettingsError";
  }
}

/** What the user set for the runs of one project, in no file of it; all its worktrees share it. */
export interface RunSettings {
  /** Whether runs work in a worktree, true while the user set nothing; throws UserSettingsError. */
  worktree(projectDir: string): Promise<boolean>;
  saveWorktree(projectDir: string, value: boolean): Promise<void>;
}
