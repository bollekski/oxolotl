// The map settings, kept in the UI state per project folder, survive editor and worker restarts.
import {
  DEFAULT_MAP_SETTINGS,
  type MapSettings,
  parseMapSettings,
} from "../ui-facade.contract/index.ts";
import type { JsonValue, UiState } from "../ui-state.contract/index.ts";
import { entryName, updateEntry } from "./storage.ts";

/** The entry of the UI state that holds the map settings and the editor's state of a project. */
export const mapEntry = "map.settings";

/** The settings stored for the project; the defaults when none are. Throws on a broken value. */
export async function readMapSettings(
  uiState: UiState,
  projectDir: string,
): Promise<MapSettings> {
  const stored = await uiState.get(projectDir, mapEntry);
  if (stored === null) return DEFAULT_MAP_SETTINGS;
  try {
    return parseMapSettings(stored);
  } catch (error) {
    throw new BrokenMapSettingsError(
      uiState.place,
      entryName(projectDir, mapEntry),
      error,
    );
  }
}

export async function writeMapSettings(
  uiState: UiState,
  projectDir: string,
  settings: MapSettings,
): Promise<void> {
  await updateEntry(uiState, projectDir, mapEntry, (stored) => ({
    ...settings,
    ...editorEntryOf(stored),
  }));
}

/** The editor state the entry holds beside the map settings (editor-state.ts), which stays. */
function editorEntryOf(stored: JsonValue | null): { editor?: JsonValue } {
  return typeof stored === "object" &&
    stored !== null &&
    !Array.isArray(stored) &&
    stored.editor !== undefined
    ? { editor: stored.editor }
    : {};
}

/** The stored settings break the rules of map-settings; saving the map's settings again repairs them. */
export class BrokenMapSettingsError extends Error {
  constructor(place: string, key: string, cause: unknown) {
    super(
      `${place} holds unusable map settings under "${key}": ${cause instanceof Error ? cause.message : String(cause)}`,
    );
    this.name = "BrokenMapSettingsError";
  }
}
