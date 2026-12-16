// The user's settings from the plugin settings Orca shows under Settings › Plugins
// (`settings:own`, orca-plugin.json "settings").
import type { UserSettings } from "../user-settings.contract/index.ts";

/** The part of the plugin worker's API the settings use, as Orca's typings describe it. */
export interface OrcaSettingsApi {
  readonly settings: {
    /** Knows no default of the manifest: a setting never set answers nothing. */
    get(key: string): Promise<unknown>;
    set(key: string, value: string): Promise<void>;
  };
}

export function createOrcaUserSettings({
  settings,
}: OrcaSettingsApi): UserSettings {
  // Orca answers null or undefined for a setting never set; the contract knows only undefined.
  return {
    get: async (key) => (await settings.get(key)) ?? undefined,
    async update(changes) {
      for (const [key, value] of Object.entries(changes))
        await settings.set(key, value);
    },
  };
}
