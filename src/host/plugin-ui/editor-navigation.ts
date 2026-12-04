import type { EditorPage } from "../plugin-worker.contract/index.ts";
import { startPage } from "./map/model.ts";

export function initialEditorPage(
  saved: EditorPage | null,
  width: number,
): EditorPage {
  const page = saved ?? "map";
  // Below the map's minimum width the editor opens on the list, a stored map included.
  return page === "map" ? startPage(page, width) : page;
}

/** The stored page values also identify Work's views and the Pipelines section. */
export function editorLocation(page: EditorPage) {
  switch (page) {
    case "map":
    case "list":
      return { page: "work", view: page } as const;
    case "runs":
      return { page: "runs" } as const;
    case "pipelines":
      return { page: "settings", section: "pipelines" } as const;
    case "settings":
      return { page: "settings", section: "project" } as const;
  }
}
