// Which work item each agent session works on, whatever its title or prompt: per turn, from the
// agent starting to work until it waits again, the first work item one of its tool calls names by
// its whole id, as `oxo show <id>` or a write command of `oxo` does. A turn that names none leaves
// the agent where it was.

/** What an agent session of the host does now. */
export type AgentState = "working" | "waiting" | "blocked" | "done";

/** A work item a tool call may name by its id. */
export type NamedItem = { id: string };

/**
 * The work items an agent of the workspace may name; `workspace` is the host's name of it, null
 * where the host names none. Throws AgentFocusError when they cannot be read.
 */
type ItemsOf = (workspace: string | null) => Promise<readonly NamedItem[]>;

/** A terminal's agent changed its state. */
type StateChange = {
  terminal: string;
  workspace: string | null;
  state: AgentState;
};

/** What an `AgentFocus` needs from outside. */
export type AgentFocusSources = {
  itemsOf: ItemsOf;
  /** Hears that a terminal's agent moved to another item, or that its place became unclear or clear again. */
  changed: (terminal: string) => void;
};

/**
 * Where an agent works: the item its current or last turn named first, null before any turn named
 * one, and why its current turn cannot place it, null when it can.
 */
type Place = { item: string | null; problem: string | null };

/** What it knows lives in memory: a new instance knows no place until the next turn. */
export interface AgentFocus {
  /** Resolves once a new turn has read the items of its workspace. */
  status(change: StateChange): Promise<void>;
  /** A tool call of the terminal's agent ended with this input; resolves once it counted. */
  tool(terminal: string, input: unknown): Promise<void>;
  place(terminal: string): Place;
}

/** Base error of the agent focus: the items of a workspace cannot be read. */
export class AgentFocusError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "AgentFocusError";
  }
}
