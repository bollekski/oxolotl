// What the herdr app shows around the views (docs/herdr-facts.md, "Focus"): it brings an agent's
// terminal to the front, opens a terminal editor and shows its Changes panel.
import { basename, resolve } from "node:path";
import {
  type SessionObservation,
  SessionObservationError,
} from "../../logic/session-observation.contract/index.ts";
import type { Navigation } from "../ui-facade.contract/index.ts";
import type { Workspaces } from "../workspaces.contract/index.ts";
import { type CliJson, cliJson, HerdrRefusal, isRecord } from "./cli.ts";

/**
 * Brings an agent's terminal to the front in the app, for the session observation; false when
 * the app did not. The app's refusal becomes the observation's error with the app's message.
 */
export function agentFocus(
  app: CliJson = cliJson("herdr-app"),
): (terminal: string) => Promise<boolean> {
  return async (terminal) => {
    try {
      const answer = await app(["do", "agent.focus", "--terminal", terminal]);
      return isRecord(answer) && answer.ok === true;
    } catch (error) {
      if (error instanceof HerdrRefusal)
        throw new SessionObservationError(error.message, { cause: error });
      throw error;
    }
  };
}

export function createHerdrNavigation(
  app: CliJson,
  observation: Pick<SessionObservation, "focus">,
  workspaces: Pick<Workspaces, "list">,
): Navigation {
  return {
    focusTerminal: (terminal) => observation.focus(terminal),
    openFile: (workspace, path) =>
      openEditorTab(app, workspaces, workspace, path),
    // The panel of the app's main layout that shows Files or Changes; another layout lacks it,
    // and the app refuses with the reason.
    toggleSourceControl: async () => {
      await app([
        "do",
        "layout.select",
        "--stack",
        "panel-body",
        "--child",
        "changes",
      ]);
      await app(["do", "layout.toggle", "--id", "panel"]);
    },
  };
}

async function openEditorTab(
  app: CliJson,
  workspaces: Pick<Workspaces, "list">,
  workspaceId: string,
  path: string,
): Promise<void> {
  if (/^https?:\/\//i.test(path))
    throw new HerdrRefusal("browser_link", `Open ${path} in your browser.`);
  const workspace = (await workspaces.list()).find(
    ({ id }) => id === workspaceId,
  );
  if (workspace === undefined)
    throw new HerdrRefusal(
      "space_closed",
      `The project's space closed before ${path} could open. Reopen the space and try again.`,
    );
  await app([
    "do",
    "tab.new",
    JSON.stringify({
      space: workspace.id,
      folder: workspace.path,
      name: basename(path),
      argv: ["vi", resolve(workspace.path, path)],
    }),
  ]);
}
