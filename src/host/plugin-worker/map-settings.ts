// The map settings, kept in Orca's storage per project folder, survive editor and worker restarts.
import {
  DEFAULT_MAP_SETTINGS,
  type MapSettings,
  parseMapSettings,
} from "../plugin-worker.contract/index.ts";
import type { JsonValue, OrcaStorage } from "./orca.ts";
import { updateEntry } from "./storage.ts";

/** The storage key of the map settings of the project in `projectDir`. */
export function mapSettingsKey(projectDir: string): string {
  return `map.settings:${projectDir}`;
}

/** The settings stored for the project; the defaults when none are. Throws on a broken value. */
export async function readMapSettings(
  storage: OrcaStorage,
  projectDir: string,
): Promise<MapSettings> {
  const key = mapSettingsKey(projectDir);
  const stored = await storage.get(key);
  if (stored === null) return DEFAULT_MAP_SETTINGS;
  try {
    return parseMapSettings(stored);
  } catch (error) {
    throw new BrokenMapSettingsError(key, error);
  }
}

export async function writeMapSettings(
  storage: OrcaStorage,
  projectDir: string,
  settings: MapSettings,
): Promise<void> {
  await updateEntry(storage, mapSettingsKey(projectDir), (stored) => ({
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
  constructor(key: string, cause: unknown) {
    super(
      `Orca's storage holds unusable map settings under "${key}": ${cause instanceof Error ? cause.message : String(cause)}`,
    );
    this.name = "BrokenMapSettingsError";
  }
}
