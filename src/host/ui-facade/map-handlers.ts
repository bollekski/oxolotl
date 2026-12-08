// The worker's side of the map: it follows where each agent works, from the agents' states and
// tool calls the session observation reports, answers `work.live`, and peeks into and focuses an
// agent's terminal.
import {
  type AgentFocus,
  AgentFocusError,
  type AgentFocusSources,
  type NamedItem,
} from "../../logic/agent-focus.contract/index.ts";
import type { SessionObservation } from "../../logic/session-observation.contract/index.ts";
import {
  events,
  isHostRefusal,
  type LiveWork,
  type ProjectRequest,
  parsePeekRequest,
  parseProjectRequest,
  parseTerminalRequest,
  requests,
} from "../ui-facade.contract/index.ts";
import { WorkspaceNotFoundError } from "../workspaces.contract/index.ts";
import type { UiContext } from "./context.ts";
import {
  focusTerminal,
  type LiveSources,
  liveWork,
  peekTerminal,
} from "./live.ts";
import { workspaceOf } from "./workspace.ts";

/** What the map reads of a project; index.ts binds it from ProjectServices. */
type MapStore = Pick<LiveSources, "runsOf" | "unreadable" | "sessions"> & {
  /** The work items of the project in this folder. */
  itemsOf(projectDir: string): Promise<readonly NamedItem[]>;
  focusOf(sources: AgentFocusSources): AgentFocus;
  /** Hears each state change of an agent before the map follows it. */
  agentsChanged(): void;
  observation: SessionObservation;
};

/** Registers the map's requests and follows the agents' states and tool calls. */
export function handleMap(ui: UiContext, store: MapStore): void {
  const focus = store.focusOf({
    itemsOf: (workspace) => itemsOfWorkspace(ui, store, workspace),
    changed: () => ui.post(events.focusChanged, {}),
  });
  followAgents(ui, store.observation, focus, store.agentsChanged);
  ui.handle(requests.workLive, async (input) =>
    live(ui, parseProjectRequest(input), { ...store, focus }),
  );
  ui.handle(requests.terminalFocus, async (input) =>
    focusTerminal(store.observation, parseTerminalRequest(input)),
  );
  ui.handle(requests.terminalPeek, async (input) =>
    peekTerminal(store.observation, parsePeekRequest(input)),
  );
}

function followAgents(
  ui: UiContext,
  observation: SessionObservation,
  focus: AgentFocus,
  agentsChanged: () => void,
): void {
  const logged = (error: unknown) =>
    ui.log(
      `the focus of an agent: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`,
    );
  observation.onStateChange(({ terminal, workspace, state }) => {
    agentsChanged();
    if (terminal === null) return;
    return focus.status({ terminal, workspace, state }).catch(logged);
  });
  // Returns at once: a call counts only once its turn has read the items, which may outlast the
  // time the host grants a listener.
  observation.onToolCall(({ terminal, input }) => {
    void focus.tool(terminal, input).catch(logged);
  });
}

/** The work items of the project in the workspace `id` names; the failure also goes to the log. */
async function itemsOfWorkspace(
  ui: UiContext,
  store: MapStore,
  id: string | null,
): Promise<readonly NamedItem[]> {
  const fail = (cause: string, options?: { cause: unknown }): never => {
    ui.log(cause);
    throw new AgentFocusError(cause, options);
  };
  if (id === null)
    return fail("The host names no workspace for the agent's terminal.");
  try {
    const workspaces = await ui.workspaces.list();
    const workspace = workspaces.find((candidate) => candidate.id === id);
    if (workspace === undefined)
      return fail(`The host lists no workspace ${id}, where the agent works.`);
    return await store.itemsOf(workspace.path);
  } catch (error) {
    if (store.unreadable(error) || isHostRefusal(error))
      return fail(error.message, { cause: error });
    throw error;
  }
}

async function live(
  ui: UiContext,
  request: ProjectRequest,
  sources: LiveSources,
): Promise<LiveWork> {
  try {
    const workspace = await workspaceOf(ui.workspaces, request);
    return await liveWork(
      ui,
      request.project ?? workspace.path,
      workspace,
      sources,
    );
  } catch (error) {
    if (error instanceof WorkspaceNotFoundError)
      return { kind: "no-workspace", problem: error.problem };
    throw error;
  }
}
