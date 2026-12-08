// What the views keep between sessions per project folder, such as the map settings, the editor's
// state, the runs and single sessions started from the views: entries of JSON under a name.

/** A value the UI state holds: JSON. */
export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface UiState {
  /** How a message names where the state is kept, such as "the host's storage". */
  readonly place: string;
  /** The entry `entry` of the project in the folder `project`; null when it holds none. */
  get(project: string, entry: string): Promise<JsonValue | null>;
  /** Replaces the entry; it holds after the host and oxolotl restart. */
  set(project: string, entry: string, value: JsonValue): Promise<void>;
}

/** The kept UI state cannot be read or written; `message` names where and why. */
export class UiStateError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "UiStateError";
  }
}
