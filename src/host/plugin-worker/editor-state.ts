// How the user left the editor, kept with the map settings in the project's entry of Orca's
// storage, under `editor`: it holds after the editor closes and the worker restarts.
import {
  DEFAULT_MAP_SETTINGS,
  type EditorState,
  type MapSettings,
  parseEditorState,
  parseMapSettings,
} from "../plugin-worker.contract/index.ts";
import { mapSettingsKey } from "./map-settings.ts";
import type { JsonValue, OrcaStorage } from "./orca.ts";
import { updateEntry } from "./storage.ts";

/** The state stored for the project; null on the first start. Throws on a broken entry. */
export async function readEditorState(
  storage: OrcaStorage,
  projectDir: string,
): Promise<EditorState | null> {
  const key = mapSettingsKey(projectDir);
  const stored = await storage.get(key);
  if (stored === null) return null;
  try {
    const part = editorPartOf(stored);
    return part === undefined ? null : parseEditorState(part);
  } catch (error) {
    throw new BrokenEditorStateError(key, error);
  }
}

/**
 * Keeps the state beside the project's map settings. An entry whose map settings are unusable is
 * replaced with the defaults: the editor showed why when it opened.
 */
export async function writeEditorState(
  storage: OrcaStorage,
  projectDir: string,
  state: EditorState,
): Promise<void> {
  await updateEntry(storage, mapSettingsKey(projectDir), (stored) => ({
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
  constructor(key: string, cause: unknown) {
    super(
      `Orca's storage holds an unusable editor state under "${key}": ${cause instanceof Error ? cause.message : String(cause)}`,
    );
    this.name = "BrokenEditorStateError";
  }
}
