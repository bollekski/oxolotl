// The command behind a click on the status-bar item: it opens the editor of the focused
// workspace and creates the workspace's marker file first when it lacks one
// (docs/orca-facts.md, "Plugin worker").
import { editorMarker } from "../../cross-cutting/product.model/index.ts";
import type { RunStatus } from "../ui-facade.contract/index.ts";
import { WorkspaceNotFoundError } from "../workspaces.contract/index.ts";
import type { OrcaWorker } from "./orca.ts";

/** The command's id in `contributes.commands`, which the status-bar item names. */
export const OPEN_COMMAND_ID = "open";

/** What the command needs besides Orca. */
type OpenCommandDependencies = {
  statusBar: RunStatus;
  /** Creates the empty marker file in the project folder unless it exists. */
  ensureMarker(projectDir: string): Promise<unknown>;
  openMarkerByPath(projectDir: string): Promise<void>;
};

/** Registers the command; a failed click shows its cause and next step on the status-bar item. */
export function handleOpenCommand(
  orca: OrcaWorker,
  { statusBar, ensureMarker, openMarkerByPath }: OpenCommandDependencies,
): void {
  orca.commands.register(OPEN_COMMAND_ID, async () => {
    try {
      const workspace = await orca.workspaces.focused();
      await ensureMarker(workspace.path);
      await openMarker(orca, workspace, openMarkerByPath);
      await statusBar.clearFailure();
    } catch (error) {
      orca.log(
        `Open editor failed: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`,
      );
      await statusBar.showFailure(failureMessage(error));
    }
  });
}

async function openMarker(
  orca: OrcaWorker,
  workspace: { id: string; path: string },
  openMarkerByPath: OpenCommandDependencies["openMarkerByPath"],
): Promise<void> {
  try {
    await orca.host.call("editor.open", {
      workspaceId: workspace.id,
      path: editorMarker,
    });
  } catch (error) {
    // Orca's workspace list and its window can disagree. Opening the file by path lets
    // Orca locate the workspace that contains it.
    if (
      !(error instanceof Error) ||
      !("code" in error) ||
      error.code !== "action_failed" ||
      error.message !== `This window does not list ${workspace.id}.`
    )
      throw error;
    await openMarkerByPath(workspace.path);
  }
}

/** Why no editor opened and what the user does next. */
function failureMessage(error: unknown): string {
  if (error instanceof WorkspaceNotFoundError) {
    const { problem } = error;
    if (problem.problem === "none-focused")
      return "No workspace is focused. Select a workspace in Orca, then click again.";
    if (problem.problem === "ambiguous")
      return `Orca names the focused workspace only by name and branch, and ${problem.count} workspaces are "${problem.name}" on ${problem.branch}. Open ${editorMarker} in the workspace you mean.`;
  }
  const cause = error instanceof Error ? error.message : String(error);
  return `${cause}. Fix the cause, then click again; the plugin log has the details.`;
}
