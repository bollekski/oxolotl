// The worker's side of the map: it follows where each agent works, from Orca's agent states and
// the tool calls of the hook `agent.tool.after`, and answers `work.live`.
import {
  type AgentFocus,
  AgentFocusError,
  type AgentFocusSources,
  type NamedItem,
} from "../../logic/agent-focus.contract/index.ts";
import {
  events,
  type LiveWork,
  type ProjectRequest,
  parseProjectRequest,
  requests,
} from "../plugin-worker.contract/index.ts";
import { type LiveSources, liveWork } from "./live.ts";
import { isHostRefusal, type OrcaWorker } from "./orca.ts";
import { WorkspaceNotFoundError, workspaceOf } from "./workspace.ts";

/** What the map reads of a project; main.ts binds it. */
type MapStore = Pick<LiveSources, "runsOf" | "unreadable" | "sessions"> & {
  /** The work items of the project in this folder. */
  itemsOf(projectDir: string): Promise<readonly NamedItem[]>;
  focusOf(sources: AgentFocusSources): AgentFocus;
  /** Hears each agent.status.changed before the map follows it. */
  agentsChanged(): void;
};

/** Registers the map's request, the agent states it follows and the tool hook. */
export function handleMap(orca: OrcaWorker, store: MapStore): void {
  const focus = store.focusOf({
    itemsOf: (workspace) => itemsOfWorkspace(orca, store, workspace),
    changed: () => orca.panels.post(events.focusChanged, {}),
  });
  followAgents(orca, focus, store.agentsChanged);
  orca.panels.handle(requests.workLive, async (input) =>
    live(orca, parseProjectRequest(input), { ...store, focus }),
  );
}

function followAgents(
  orca: OrcaWorker,
  focus: AgentFocus,
  agentsChanged: () => void,
): void {
  const logged = (error: unknown) =>
    orca.log(
      `the focus of an agent: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`,
    );
  orca.events.on("agent.status.changed", (event) => {
    agentsChanged();
    if (event.terminalId === undefined) return;
    return focus
      .status({
        terminal: event.terminalId,
        workspace: event.workspaceListId ?? null,
        state: event.state,
      })
      .catch(logged);
  });
  // Returns at once: a call counts only once its turn has read the items, which may outlast the
  // time Orca grants a hook.
  orca.hooks.on("agent.tool.after", ({ terminalId, input }) => {
    if (terminalId !== undefined)
      void focus.tool(terminalId, input).catch(logged);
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
    const { workspaces } = await orca.host.call("workspace.list", {});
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
    const workspace = await workspaceOf(orca.host, request);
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
