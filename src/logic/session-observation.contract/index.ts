// The agents and terminals a host runs and their states, as the map, the live view, the list of
// single sessions and the status bar read them. A workspace is named by the host's id of it.

/** What an agent of the host does now. */
export type ObservedState = "working" | "blocked" | "waiting" | "done";

/** An agent the host runs; null fields the host does not know. */
export type ObservedAgent = {
  /** The terminal it runs in. */
  terminal: string | null;
  title: string | null;
  /** The host's name of the agent, such as the program it started. */
  agent: string | null;
  state: ObservedState;
  /** When the agent entered `state`, in milliseconds since the epoch. */
  stateStartedAt: number;
  /** The title of the run's task the agent works on while it holds one; null while it holds none. */
  task: string | null;
};

/** The open terminals of a workspace; a cut list may omit open ones. */
export type TerminalListing = { terminals: string[]; truncated: boolean };

/** A terminal's newest lines as plain text; `truncated` when older ones were left out. */
export type TerminalLines = { lines: string[]; truncated: boolean };

/** An agent changed its state; the host names its terminal and workspace where it knows them. */
export type StateChange = {
  terminal: string | null;
  workspace: string | null;
  state: ObservedState;
};

/** A tool call of the agent in `terminal` ended with this input, whose shape is the agent's own. */
export type ToolCall = { terminal: string; input: unknown };

export interface SessionObservation {
  /** The agents of the workspace. */
  agents(workspace: string): Promise<ObservedAgent[]>;
  /** The open terminals of the workspace. */
  terminals(workspace: string): Promise<TerminalListing>;
  /** At most `lines` of the terminal's newest lines. */
  read(terminal: string, lines: number): Promise<TerminalLines>;
  /** Brings the terminal to the front; false when it did not come to the front, as when another focus won. */
  focus(terminal: string): Promise<boolean>;
  /** Hears each state change of an agent; the host waits for a returned promise. */
  onStateChange(listener: (change: StateChange) => void | Promise<void>): void;
  /** Hears each finished tool call of an agent; returns at once, as the host grants a listener little time. */
  onToolCall(listener: (call: ToolCall) => void): void;
}

/** Base error of the session observation: the host refused a read or a focus; `message` says why. */
export class SessionObservationError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "SessionObservationError";
  }
}

/** The host refused because the user has not allowed oxolotl to read or focus its terminals. */
export class ObservationDeniedError extends SessionObservationError {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "ObservationDeniedError";
  }
}
