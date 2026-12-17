// The module of each view of views.js, by the view's name (ui.js, "How to add a native view").

import { BoardView } from "./board.js";
import { CompanionView } from "./companion.js";
import { ListView } from "./list.js";
import { PipelinesView } from "./pipelines.js";
import { RunsView } from "./runs.js";
import { SettingsView } from "./settings.js";
import { StartView } from "./start.js";

export const viewModules = {
  list: ListView,
  board: BoardView,
  runs: RunsView,
  settings: SettingsView,
  pipelines: PipelinesView,
  companion: CompanionView,
  start: StartView,
};
