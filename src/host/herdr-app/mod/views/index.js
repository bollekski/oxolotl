// The module of each view of views.js, by the view's name (ui.js, "How to add a native view").

import { ListView } from "./list.js";
import { MapView } from "./map.js";
import { PipelinesView } from "./pipelines.js";
import { RunsView } from "./runs.js";
import { SettingsView } from "./settings.js";
import { StartView } from "./start.js";

export const viewModules = {
  map: MapView,
  list: ListView,
  runs: RunsView,
  settings: SettingsView,
  pipelines: PipelinesView,
  start: StartView,
};
