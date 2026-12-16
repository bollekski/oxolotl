// The settings the user gives oxolotl outside any project, such as the default agent, each agent's
// model and effort, and the prompts of the capture buttons and of a single session.

export interface UserSettings {
  /** The value the user set under `key`, as they wrote it; undefined while they set none. */
  get(key: string): Promise<unknown>;
  readonly file?: string;
  update(changes: Readonly<Record<string, string>>): Promise<void>;
}

/** The user's settings cannot be read; `message` names where and why. */
export class UserSettingsError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "UserSettingsError";
  }
}
