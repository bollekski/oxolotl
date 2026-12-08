// The primitives of a runner that only supervises agents: it starts agent sessions, sends them
// text, reads their states and waits for news of them, but keeps no run or task of its own. The
// task graph (`logic/task-graph`) answers the run facade on top of them.

/** Where an agent session works, as the runner made it. */
export type Workspace = { path: string; branch: string };

/** A new worktree on a branch of its own, named after the item a run or session works on first. */
export type WorktreeRequest = { item: string; base: string };

/** An agent session to start as a child of the session this process runs in. */
export type SessionLaunch = {
  /** The folder the agent works in. */
  workspace: string;
  /** The runner's name of the agent; null for the runner's default. */
  agent: string | null;
  /** null leaves it to the agent; an effort needs a model. */
  model: string | null;
  effort: string | null;
  /** The agent's first prompt. */
  prompt: string;
};

/**
 * What a session does as the runner sees it now. `turn` counts the agent's turns, so two pauses
 * of one session are told apart.
 */
export type SessionState =
  /** The agent works on its turn. */
  | { kind: "working" }
  /** The agent ended its turn and waits for text. */
  | { kind: "idle"; turn: number }
  /** The agent stopped in its turn and asks the user, such as for a permission. */
  | { kind: "blocked"; turn: number; reason: string }
  /** The session is gone, or the runner no longer knows it. */
  | { kind: "ended"; reason: string };

export interface AgentSessions {
  /** The runner's id of the session this process runs in. Throws when it runs in none. */
  ownSession(): string;
  /** Creates a worktree for a run. Throws when the runner refuses it. */
  createWorktree(request: WorktreeRequest): Promise<Workspace>;
  /** Starts an agent session and answers the runner's id of it. */
  startSession(launch: SessionLaunch): Promise<string>;
  /** Types the text into the session as a message of the user. */
  prompt(session: string, text: string): Promise<void>;
  /** The state of each session, read afresh; a session the runner does not know is ended. */
  states(sessions: string[]): Promise<Map<string, SessionState>>;
  /**
   * Resolves when the state of one of the sessions changed, or after the timeout. It may also
   * resolve without a change, or reject with SessionNewsLost when the runner dropped its news; the
   * caller reads the states afresh either way.
   */
  waitForNews(sessions: string[], timeoutMs: number): Promise<void>;
}

/** The runner lost the news of its sessions, such as on a restart; a fresh read recovers them. */
export class SessionNewsLost extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "SessionNewsLost";
  }
}
