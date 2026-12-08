// Workspaces from Orca's workspace API inside the plugin worker (docs/orca-facts.md,
// "Workspaces"): workspace.list and workspace.readContext.
import {
  type Workspace,
  WorkspaceNotFoundError,
  type Workspaces,
} from "../workspaces.contract/index.ts";

/** What `workspace.readContext` answers; older Orca names only branch and name. */
export type FocusedContext = {
  workspaceId?: string;
  branch: string;
  displayName: string;
} | null;

/** The part of the plugin worker's API the workspaces use, as Orca's typings describe it. */
export interface OrcaWorkspacesApi {
  readonly host: {
    call(
      method: "workspace.readContext",
      params: object,
    ): Promise<FocusedContext>;
    call(
      method: "workspace.list",
      params: object,
    ): Promise<{ workspaces: Workspace[] }>;
  };
}

export function createOrcaWorkspaces(orca: OrcaWorkspacesApi): Workspaces {
  const list = async () =>
    (await orca.host.call("workspace.list", {})).workspaces;
  return {
    list,
    async focused() {
      const context = await orca.host.call("workspace.readContext", {});
      if (context === null)
        throw new WorkspaceNotFoundError({ problem: "none-focused" });
      return matching(await list(), context);
    },
  };
}

/**
 * The workspace `workspace.readContext` names by id or, on older Orca, only by branch and name,
 * which must then match exactly one listed workspace.
 */
function matching(
  workspaces: Workspace[],
  context: NonNullable<FocusedContext>,
): Workspace {
  const byId = workspaces.find((w) => w.id === context.workspaceId);
  if (byId !== undefined) return byId;
  const named = workspaces.filter(
    (w) => w.name === context.displayName && w.branch === context.branch,
  );
  const [only, ...others] = named;
  if (only === undefined || others.length > 0)
    throw new WorkspaceNotFoundError({
      problem: "ambiguous",
      count: named.length,
      name: context.displayName,
      branch: context.branch,
    });
  return only;
}
