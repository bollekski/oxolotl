// What the herdr app shows around the views (docs/herdr-facts.md, "Focus"): it brings an agent's
// terminal to the front and shows its Changes panel. It has no editor that opens a file.
import type { SessionObservation } from "../../logic/session-observation.contract/index.ts";
import type { Navigation } from "../ui-facade.contract/index.ts";
import { type CliJson, HerdrRefusal } from "./cli.ts";

export function createHerdrNavigation(
  app: CliJson,
  observation: Pick<SessionObservation, "focus">,
): Navigation {
  return {
    focusTerminal: (terminal) => observation.focus(terminal),
    openFile: async (_workspace, path) => {
      throw new HerdrRefusal(
        "no_editor",
        `The herdr app has no editor that opens a file. Open ${path} of the project in your editor.`,
      );
    },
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
