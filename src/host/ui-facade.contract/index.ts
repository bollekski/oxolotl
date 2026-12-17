import type {
  BoardFacts,
  DebtStatus,
  ItemStatus,
  TodoStatus,
} from "../../logic/work.contract/index.ts";
import { type MapSettings, parseMapSettings } from "./map-settings.ts";

import {
  type ProjectRequest,
  parseProjectRequest,
  type WorkspaceProblem,
} from "./project.ts";

export * from "./appearance.ts";
export * from "./companion.ts";
export * from "./editor-state.ts";
export * from "./facade.ts";
export type {
  AgentState,
  LiveWork,
  RunWorker,
  WorkspaceAgent,
} from "./map.ts";
export {
  DEFAULT_MAP_SETTINGS,
  DEFAULT_PULSE,
  type MapSettings,
  PULSE_KEYS,
  PULSE_LIMITS,
  type Pulse,
  type PulseFault,
  parseMapSettings,
  parseRefreshSeconds,
  pulseFault,
  REFRESH_SECONDS,
} from "./map-settings.ts";
export * from "./pipelines.ts";
export {
  type ProjectRequest,
  parseProjectRequest,
  type WorkspaceProblem,
} from "./project.ts";
export * from "./project-settings.ts";
export * from "./requirements.ts";
export * from "./runs.ts";
export * from "./start.ts";

// What the editor and the worker say through `plugin.request` (docs/components.md, "Contracts
// between the parts"): internal, shipped together, unversioned.

/** `work.list`: the work items, todos and debts of the project, or why there are none to show. */
export type WorkList =
  | ((
      | {
          kind: "content";
          /** The name of the project: the last segment of its folder. */
          project: string;
          /** Every work item, each parent before its children, siblings ordered by id. */
          items: ItemStatus[];
          board?: Omit<BoardFacts, "revisions"> & {
            deliveredAt: Record<string, string>;
          };
          /** Every open todo, ordered by id. */
          todos: TodoStatus[];
          /** Every debt that is neither paid nor superseded, ordered by id. */
          debts: DebtStatus[];
          /** The ids of the stories and bugs in the frontier, the ones a run may start for, in the order of `items`. */
          frontier: string[];
        }
      | {
          kind: "empty";
          /** The folder of the work store, relative to the project, such as `reqs`. */
          workDir: string | null;
        }
      | {
          kind: "error";
          /** What went wrong, with the file where known, in the words of the store. */
          cause: string;
        }
    ) & { refreshable?: true })
  /** The project has no settings file yet: setup has not run. */
  | { kind: "not-set-up" }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/**
 * `project.focused`: the folder of the focused workspace's project and the id of that workspace, as
 * `workspace.changed` names it; an editor on an empty marker file asks which project it shows.
 */
export type ProjectFocused =
  | { kind: "focused"; project: string; workspace: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** `context.open`: opened, or why the host did not open the ProjectContext file. */
export type ContextOpen =
  | { kind: "opened" }
  | { kind: "error"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** `map.settings`: the map settings stored for the project, the defaults when none are. */
export type MapSettingsAnswer =
  | { kind: "settings"; settings: MapSettings }
  | {
      kind: "error";
      /** Why the stored settings are unusable, naming the storage key. */
      cause: string;
    }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** `map.saveSettings`: the settings to keep for the project. */
export type SaveMapSettings = ProjectRequest & { settings: MapSettings };

/** `map.saveSettings`: saved, or why not. */
export type MapSettingsSaved =
  | { kind: "saved" }
  | { kind: "error"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/**
 * `work.watch`: the worker watches the project's work store and its settings files (the
 * ProjectContext and the pipelines) and posts `work.changed` on every change. The editor renews the watch now and then: an unrenewed watch ends, and a renewal that
 * names another `watchId` means the worker or its watch started anew and may have missed changes.
 */
export type WorkWatch =
  | {
      kind: "watching";
      /** The absolute project folder, as `work.changed` names it. */
      project: string;
      /** Names this watch; a new one after the worker or the watch started anew. */
      watchId: string;
    }
  | {
      kind: "unwatched";
      project: string;
      /** Why the worker cannot watch the work store, such as a missing folder. */
      cause: string;
    }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** `work.changed`, posted by the worker: the work store or a settings file of `project` changed. */
export type WorkChanged = { project: string };

/** How often the editor renews `work.watch`; the worker ends a watch unrenewed for three times as long. */
export const WATCH_RENEWAL_MS = 60_000;

/** What the worker posts to the editor on its own. */
export const events = {
  workChanged: "work.changed",
  /** One or more agents changed state; ask `work.live`. */
  agentStateChanged: "agent-state.changed",
  /** An agent moved to another work item, or its place became unclear or clear again; ask `work.live`. */
  focusChanged: "focus.changed",
} as const;

/**
 * `host.capabilities`: the optional capabilities of the host that shows the views. A view hides
 * each control that needs a missing one.
 */
export type HostCapabilities = {
  /** The host brings an agent's terminal to the front and opens files in its editor. */
  navigation: boolean;
  /** The host shows the running run in a status of its own, such as a status bar. */
  status: boolean;
};

/** `item.open`: the work item or debt to open in the host's editor, by its id. */
export type ItemOpenRequest = ProjectRequest & { id: string };

/** `item.open`: opened, or why the host did not open the file; the same as `context.open`. */
export type ItemOpen = ContextOpen;

/** `terminal.focus`: the terminal to bring to the front in the host. */
export type TerminalRequest = { terminal: string };

/** `terminal.focus`: shown, not shown because another focus won, or why the host refused. */
export type TerminalFocus =
  | { kind: "focused" }
  | { kind: "not-focused" }
  | { kind: "error"; cause: string };

/** `terminal.peek`: the terminal and how many of its newest lines to read, 1 to `PEEK_MAX_LINES`. */
export type PeekRequest = TerminalRequest & { lines: number };

/** The most lines `terminal.peek` reads at once. */
const PEEK_MAX_LINES = 2000;

/** `terminal.peek`: the newest lines; `denied` when the host refuses the read for want of the user's approval. */
export type TerminalPeek =
  | { kind: "lines"; lines: string[]; truncated: boolean }
  | { kind: "denied" }
  | { kind: "error"; cause: string };

export const requests = {
  workList: "work.list",
  pluginLog: "plugin.log",
  workWatch: "work.watch",
  projectFocused: "project.focused",
  contextOpen: "context.open",
  mapSettings: "map.settings",
  mapSaveSettings: "map.saveSettings",
  itemOpen: "item.open",
  workLive: "work.live",
  terminalFocus: "terminal.focus",
  terminalPeek: "terminal.peek",
  hostCapabilities: "host.capabilities",
} as const;

/** Parses the input of `map.saveSettings`; throws naming what is wrong. */
export function parseSaveMapSettings(input: unknown): SaveMapSettings {
  const { project } = parseProjectRequest(input);
  const settings = parseMapSettings((input as { settings?: unknown }).settings);
  return { project, settings };
}

/** Parses the input of `item.open`; throws with the input it got for anything else. */
export function parseItemOpenRequest(input: unknown): ItemOpenRequest {
  const { project } = parseProjectRequest(input);
  const id = (input as { id?: unknown }).id;
  if (typeof id !== "string" || id === "")
    throw new Error(
      `item.open needs {"project", "id": <id of a work item or debt>}, got ${JSON.stringify(input)}. Send the id of the work item.`,
    );
  return { project, id };
}

/** Parses the input of `terminal.focus`; throws with the input it got for anything else. */
export function parseTerminalRequest(input: unknown): TerminalRequest {
  const terminal =
    typeof input === "object" && input !== null && "terminal" in input
      ? input.terminal
      : undefined;
  if (typeof terminal !== "string" || terminal === "")
    throw new Error(
      `A terminal request needs {"terminal": <handle>}, got ${JSON.stringify(input)}. Send the terminal of the badge or agent.`,
    );
  return { terminal };
}

/** Parses the input of `terminal.peek`; throws with the input it got for anything else. */
export function parsePeekRequest(input: unknown): PeekRequest {
  const { terminal } = parseTerminalRequest(input);
  const lines = (input as { lines?: unknown }).lines;
  if (
    typeof lines !== "number" ||
    !Number.isInteger(lines) ||
    lines < 1 ||
    lines > PEEK_MAX_LINES
  )
    throw new Error(
      `terminal.peek needs {"terminal", "lines": <integer from 1 to ${PEEK_MAX_LINES}>}, got ${JSON.stringify(input)}. Send how many lines the peek shows.`,
    );
  return { terminal, lines };
}
export * from "./skills.ts";
