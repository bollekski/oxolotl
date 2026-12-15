// What oxolotl knows of the agents it starts, whichever runner starts them: where an agent reads
// skills and instructions, which models and efforts to offer for it, how it calls a skill, and how
// to read its session files.

export type Measured<Value> = Value | { unavailable: string };

/** A message the user typed into an agent's session. */
export type UserMessage = {
  /** When the agent recorded it, ISO 8601 in UTC. */
  at: string;
  text: string;
};

/** An agent's canonical name and skill locations, relative to the project or user directory. */
export type AgentSkills = {
  readonly name: string;
  /** Project instructions file relative to the project root, or null if the agent reads AGENTS.md. */
  readonly instructionsFile: string | null;
  /** The first folder is where setup installs project skills. */
  readonly projectFolders: readonly [string, ...string[]];
  readonly userFolders: readonly string[];
  /** Glob patterns for the roots where marketplaces store user plugins. */
  readonly userPluginRoots: readonly string[];
};

/** oxolotl's own hooks: the read hook hands an agent the debts of a file it reads, the activity hook reports its tool calls. */
export const ownHooks = ["read", "activity"] as const;
export type OwnHook = (typeof ownHooks)[number];

/** How one of oxolotl's hooks is entered in an agent's hook settings. */
export type HookEntry = {
  /** The agent's event the hook runs on, such as the end of a tool call. */
  event: string;
  /** Which tools the hook runs for, in the agent's matcher syntax; null: every tool. */
  matcher: string | null;
  /** The command the agent runs, a binary that comes with the CLI. */
  command: string;
};

/**
 * Where an agent reads the hooks of a project and which of oxolotl's hooks it runs there. Every
 * agent with hooks takes them in one format: `hooks.<event>` lists groups of a `matcher` and
 * `hooks` of `{type: "command", command}`.
 */
export type AgentHooks = {
  /** The project file of the agent's hook settings, relative to the project root. */
  file: string;
  /** Each of oxolotl's hooks the agent runs; one it lacks is missing. */
  entries: Partial<Record<OwnHook, HookEntry>>;
};

/** What to offer for an agent's model and effort; null efforts: the agent takes no effort. */
export type ModelOffer = { id: string; efforts: string[] | null };

/** A missing source returns undefined. An empty catalog is authoritative. */
export interface ModelSource {
  modelsFor(agent: string): Promise<ModelOffer[] | undefined>;
}

export interface ModelCatalog {
  /** Suggestions only. A pipeline may name any model. */
  modelsFor(agent: string): Promise<ModelOffer[]>;
}

export class ModelCatalogError extends Error {}

/** Tokens and cost a session recorded for a stretch of its records, and the model and effort it named. */
export type TokenUsage = {
  model?: string | undefined;
  effort?: string | undefined;
  inputTokens: Measured<number>;
  outputTokens: Measured<number>;
  cacheReadTokens: Measured<number>;
  cacheWriteTokens: Measured<number>;
  cost: Measured<{ amount: number; currency: string }>;
};

/** Which sessions of an agent to look at. */
export type SessionSearch = {
  /** The folder the session worked in; a session of another folder or of a subagent is left out. */
  checkout: string;
  /** Epoch milliseconds; a session file last written before it is left out. */
  since: number;
  /** Texts the session file contains, each of them. */
  mentions: readonly string[];
};

/** A prompt the session's own conversation received, by the position of its record in the session. */
export type SessionPrompt = {
  record: number;
  /** When the agent recorded it, epoch milliseconds; undefined when the record names no time. */
  at: number | undefined;
  /** The prompt's text parts, in order. */
  texts: string[];
};

/** One session of an agent as its session file records it. */
export interface AgentSession {
  /** Oldest first. */
  readonly prompts: readonly SessionPrompt[];
  /** When the agent wrote its newest record that names a time, epoch ms; undefined when none does. */
  readonly lastAt: number | undefined;
  /** Tokens and cost from the record `start` on, up to the turn that spans `end` (epoch ms). */
  usage(start: number, end: number | undefined): TokenUsage;
  /**
   * The messages the user typed in the records from `from` up to before `to`, oldest first,
   * without the text the agent or its host injects.
   */
  typedMessages(from: number, to: number | undefined): UserMessage[];
}

/** The session files of one agent on this host. */
export interface AgentSessions {
  /**
   * The sessions that match the search, one at a time. Throws an error with a `code` when a
   * session file cannot be read or parsed.
   */
  find(search: SessionSearch): AsyncIterable<AgentSession>;
  /** The folders where `find` looks for the sessions of the search. */
  folders(search: SessionSearch): string[];
}

export interface AgentCatalog extends ModelCatalog {
  /**
   * Resolves the name or alias used in a pipeline. Throws UnknownAgentError when the agent has no
   * known skills folder. Does not require the agent to be installed.
   */
  agentSkills(agent: string): AgentSkills;
  /** A skill invocation as the named agent writes it. */
  skillInvocation(agent: string, skill: string): string;
  /**
   * The prompt as the agent of this canonical name reads it: a skill called with a leading `/` in
   * the agent's syntax, everything else as it is.
   */
  inSkillSyntax(agent: string, prompt: string): string;
  /** The session files of the agent of this canonical name; null when the catalog cannot read them. */
  sessionsOf(agent: string): AgentSessions | null;
  /** oxolotl's hooks for the agent of this canonical name; null when the agent runs no hooks. */
  hooksOf(agent: string): AgentHooks | null;
}

/** The catalog knows no agent of the name a pipeline gave. */
export class UnknownAgentError extends Error {
  constructor(agent: string) {
    super(
      `Pipeline agent "${agent}" has no known project skills folder. Choose an agent supported by project setup in the pipeline's roles.`,
    );
    this.name = "UnknownAgentError";
  }
}
