// The part of Orca's worker API this worker uses, as Orca's own typings describe it
// (`orca plugin types`), so the repository type-checks without Orca installed.
import type { JsonValue, UiState } from "../ui-state.contract/index.ts";
import type { UserSettings } from "../user-settings.contract/index.ts";
import type { Workspaces } from "../workspaces.contract/index.ts";

export type TerminalList = { terminals: { id: string }[]; truncated: boolean };

export interface OrcaHost {
  call(
    method: "editor.open",
    params: { workspaceId: string; path: string },
  ): Promise<unknown>;
  call(
    method: "agents.list",
    params: { workspaceId: string },
  ): Promise<{ agents: ListedAgent[] }>;
  call(
    method: "terminal.list",
    params: { workspaceId: string },
  ): Promise<TerminalList>;
  call(
    method: "terminal.focus",
    params: { terminalId: string },
  ): Promise<{ focused: boolean }>;
  call(
    method: "terminal.read",
    params: { terminalId: string; maxLines: number },
  ): Promise<{ lines: string[]; truncated: boolean }>;
  call(method: "commands.run", params: { action: string }): Promise<unknown>;
  call(method: "statusBar.update", params: StatusBarItem): Promise<unknown>;
}

/** An agent `agents.list` names; null fields Orca does not know. */
export type ListedAgent = {
  terminalId: string | null;
  title: string | null;
  agent: string | null;
  state: "working" | "blocked" | "waiting" | "done";
  /** When the agent entered `state`, in milliseconds since the epoch. */
  stateStartedAt: number;
  sessionId?: string | null;
  /** The orchestration task the agent works on while its dispatch is open (docs/orca-facts.md). */
  task?: { title: string } | null;
};

/** `agent.status.changed` as far as the worker reads it; `workspaceListId` is an id of `workspace.list`. */
type AgentStatusEvent = {
  terminalId?: string;
  workspaceListId?: string;
  state: ListedAgent["state"];
};

/** The hook `agent.tool.after` as far as the worker reads it; `input` has its own shape per agent. */
type ToolEvent = { terminalId?: string; input: unknown };

/**
 * A status-bar item of the manifest as `statusBar.update` changes it. The update takes no
 * `command`: the item keeps the one the manifest gives it (docs/orca-facts.md, "Status bar").
 */
export type StatusBarItem = {
  id: string;
  visible: true;
  text: string;
  icon: "activity" | "warning";
  tone: "neutral" | "accent" | "danger";
  tooltip: string;
};

/**
 * The object Orca passes to the worker's default-exported `activate`, with its workspaces, storage
 * and settings behind the host contracts main.ts binds.
 */
export interface OrcaWorker {
  readonly host: OrcaHost;
  readonly workspaces: Workspaces;
  readonly uiState: UiState;
  readonly userSettings: UserSettings;
  readonly commands: {
    /** Runs `handler` for a command of `contributes.commands`, such as a status-bar item's. */
    register(
      commandId: string,
      handler: () => Promise<void>,
    ): { dispose(): void };
  };
  readonly panels: {
    /** Answers the editor's `plugin.request(name, input)`; a thrown error reaches the editor. */
    handle(
      name: string,
      handler: (input: unknown) => Promise<unknown>,
    ): { dispose(): void };
    /** To every open panel and editor of this plugin; fire and forget. */
    post(event: string, payload: JsonValue): void;
  };
  readonly events: {
    /** Only events the manifest lists in `contributes.events` arrive. */
    on(
      event: "agent.status.changed",
      handler: (payload: AgentStatusEvent) => void | Promise<void>,
    ): { dispose(): void };
  };
  readonly hooks: {
    /** Only hooks the manifest lists in `contributes.hooks` run; Orca waits at most 2 s. */
    on(
      hook: "agent.tool.after",
      handler: (event: ToolEvent) => void,
    ): { dispose(): void };
  };
  /** Lands in `orca plugin logs`. */
  log(message: string): void;
}

/** Orca refused a host call; it says why in `message` and names the reason in `code`. */
export function isHostRefusal(
  error: unknown,
): error is Error & { code: string } {
  return (
    error instanceof Error && "code" in error && typeof error.code === "string"
  );
}
