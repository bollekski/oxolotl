// UI state in the plugin's own storage of Orca (`storage:own`), shared by the worker and the
// editor. Each entry keeps the key it had before the contract existed: "<entry>:<project folder>".
import type { JsonValue, UiState } from "../ui-state.contract/index.ts";

/** The part of the plugin worker's API the UI state uses, as Orca's typings describe it. */
export interface OrcaStorageApi {
  readonly storage: {
    /** null when the key is absent. */
    get(key: string): Promise<JsonValue | null>;
    set(key: string, value: JsonValue): Promise<void>;
  };
}

export function createOrcaUiState({ storage }: OrcaStorageApi): UiState {
  const key = (project: string, entry: string) => `${entry}:${project}`;
  return {
    place: "Orca's storage",
    get: (project, entry) => storage.get(key(project, entry)),
    set: (project, entry, value) => storage.set(key(project, entry), value),
  };
}
