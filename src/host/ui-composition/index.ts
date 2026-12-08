// The UI facade composed for its hosts: the project's services every host passes alike, and the
// whole facade of `oxo ui`. A unit of its own, so the CLI loads it only for `oxo ui`.
export {
  type LocalUi,
  type LocalUiSettings,
  projectFolderHost,
  serveLocalUi,
  type UiHost,
} from "./local-ui.ts";
export { type UiServicesHost, uiProjectServices } from "./ui-services.ts";
