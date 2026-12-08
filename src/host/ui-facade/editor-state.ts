// How the user left the editor, kept with the map settings in the project's entry of the UI
// state, under `editor`: it holds after the editor closes and the worker restarts.
import {
  DEFAULT_MAP_SETTINGS,
  type EditorState,
  type MapSettings,
  parseEditorState,
  parseMapSettings,
} from "../ui-facade.contract/index.ts";
import type { JsonValue, UiState } from "../ui-state.contract/index.ts";
import { mapEntry } from "./map-settings.ts";
import { entryName, updateEntry } from "./storage.ts";

/** The state stored for the project; null on the first start. Throws on a broken entry. */
export async function readEditorState(
  uiState: UiState,
  projectDir: string,
): Promise<EditorState | null> {
  const stored = await uiState.get(projectDir, mapEntry);
  if (stored === null) return null;
  try {
    const part = editorPartOf(stored);
    return part === undefined ? null : parseEditorState(part);
  } catch (error) {
    throw new BrokenEditorStateError(
      uiState.place,
      entryName(projectDir, mapEntry),
      error,
    );
  }
}

/**
 * Keeps the state beside the project's map settings. An entry whose map settings are unusable is
 * replaced with the defaults: the editor showed why when it opened.
 */
export async function writeEditorState(
  uiState: UiState,
  projectDir: string,
  state: EditorState,
): Promise<void> {
  await updateEntry(uiState, projectDir, mapEntry, (stored) => ({
    ...usableMapSettings(stored),
    editor: state,
  }));
}

/** The editor's part of an entry, undefined without one; throws for an entry that is no object. */
function editorPartOf(stored: JsonValue): JsonValue | undefined {
  if (typeof stored !== "object" || stored === null || Array.isArray(stored))
    throw new Error(
      `the entry must be an object, got ${JSON.stringify(stored)}`,
    );
  return stored.editor;
}

function usableMapSettings(stored: JsonValue | null): MapSettings {
  if (stored === null) return DEFAULT_MAP_SETTINGS;
  try {
    return parseMapSettings(stored);
  } catch {
    return DEFAULT_MAP_SETTINGS;
  }
}

export class BrokenEditorStateError extends Error {
  constructor(place: string, key: string, cause: unknown) {
    super(
      `${place} holds an unusable editor state under "${key}": ${cause instanceof Error ? cause.message : String(cause)}`,
    );
    this.name = "BrokenEditorStateError";
  }
}
