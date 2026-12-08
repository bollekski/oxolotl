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
  type LiveWork,
  type ProjectRequest,
  parsePeekRequest,
  parseProjectRequest,
  parseTerminalRequest,
  requests,
} from "../plugin-worker.contract/index.ts";
import { WorkspaceNotFoundError } from "../workspaces.contract/index.ts";
import {
  focusTerminal,
  type LiveSources,
  liveWork,
  peekTerminal,
} from "./live.ts";
import { isHostRefusal, type OrcaWorker } from "./orca.ts";
import { workspaceOf } from "./workspace.ts";

/** What the map reads of a project; main.ts binds it. */
type MapStore = Pick<LiveSources, "runsOf" | "unreadable" | "sessions"> & {
  /** The work items of the project in this folder. */
  itemsOf(projectDir: string): Promise<readonly NamedItem[]>;
  focusOf(sources: AgentFocusSources): AgentFocus;
  /** Hears each state change of an agent before the map follows it. */
  agentsChanged(): void;
  observation: SessionObservation;
};

/** Registers the map's requests and follows the agents' states and tool calls. */
export function handleMap(orca: OrcaWorker, store: MapStore): void {
  const focus = store.focusOf({
    itemsOf: (workspace) => itemsOfWorkspace(orca, store, workspace),
    changed: () => orca.panels.post(events.focusChanged, {}),
  });
  followAgents(orca, store.observation, focus, store.agentsChanged);
  orca.panels.handle(requests.workLive, async (input) =>
    live(orca, parseProjectRequest(input), { ...store, focus }),
  );
  orca.panels.handle(requests.terminalFocus, async (input) =>
    focusTerminal(store.observation, parseTerminalRequest(input)),
  );
  orca.panels.handle(requests.terminalPeek, async (input) =>
    peekTerminal(store.observation, parsePeekRequest(input)),
  );
}

function followAgents(
  orca: OrcaWorker,
  observation: SessionObservation,
  focus: AgentFocus,
  agentsChanged: () => void,
): void {
  const logged = (error: unknown) =>
    orca.log(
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
  orca: OrcaWorker,
  store: MapStore,
  id: string | null,
): Promise<readonly NamedItem[]> {
  const fail = (cause: string, options?: { cause: unknown }): never => {
    orca.log(cause);
    throw new AgentFocusError(cause, options);
  };
  if (id === null)
    return fail("Orca names no workspace for the agent's terminal.");
  try {
    const workspaces = await orca.workspaces.list();
    const workspace = workspaces.find((candidate) => candidate.id === id);
    if (workspace === undefined)
      return fail(`Orca lists no workspace ${id}, where the agent works.`);
    return await store.itemsOf(workspace.path);
  } catch (error) {
    if (store.unreadable(error) || isHostRefusal(error))
      return fail(error.message, { cause: error });
    throw error;
  }
}

async function live(
  orca: OrcaWorker,
  request: ProjectRequest,
  sources: LiveSources,
): Promise<LiveWork> {
  try {
    const workspace = await workspaceOf(orca.workspaces, request);
    return await liveWork(
      orca,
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
