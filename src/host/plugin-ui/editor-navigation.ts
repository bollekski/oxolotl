import type { EditorPage } from "../ui-facade.contract/index.ts";
import { startPage } from "./map/model.ts";
import type { HostIdentity } from "./texts/index.ts";

/** A browser on `oxo ui` is no host of agent sessions, so nothing there could stand beside one. */
export function offersCompanion(host: HostIdentity): boolean {
  return host.kind === "plugin";
}

export function initialEditorPage(
  saved: EditorPage | null,
  width: number,
  host: HostIdentity,
): EditorPage {
  const page =
    saved === null || (saved === "companion" && !offersCompanion(host))
      ? "map"
      : saved;
  // Below the map's minimum width the editor opens on the list, a stored map included.
  return page === "map" ? startPage(page, width) : page;
}

/** The stored page values also identify Work's views and the Pipelines section. */
export function editorLocation(page: EditorPage) {
  switch (page) {
    case "map":
    case "list":
    case "board":
      return { page: "work", view: page } as const;
    case "runs":
      return { page: "runs" } as const;
    case "pipelines":
      return { page: "settings", section: "pipelines" } as const;
    case "settings":
      return { page: "settings", section: null } as const;
    case "companion":
      return { page: "companion" } as const;
  }
}
