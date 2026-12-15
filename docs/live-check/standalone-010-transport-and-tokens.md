# Editor transport and theme

Repeat in English and German, in both light and dark themes. Switch theme with the editor open.
Check that backgrounds, text, borders, selection and keyboard focus change together.

1. Open `orca plugin open local.oxolotl --editor test/fixtures/map-delivery/plugin.oxo`.
   In Work (Arbeit), switch between map and list. Select an entry, open Start and cancel.
   Check the localized labels, badges and details. Change the editor font size and check both views.
2. Open `orca plugin open local.oxolotl --editor test/fixtures/run/plugin.oxo`.
   Select Runs (Läufe), check the localized empty state and open the compose dialog. Cancel without starting a run.
3. Open `orca plugin open local.oxolotl --editor test/fixtures/pipelines/plugin.oxo`.
   Open Settings (Einstellungen), expand Pipelines and inspect the steps. Tab through the controls.
4. Open `orca plugin open local.oxolotl --editor test/fixtures/page-loading/plugin.oxo` for loading,
   `orca plugin open local.oxolotl --editor test/fixtures/without-settings/plugin.oxo` for setup and
   `orca plugin open local.oxolotl --editor test/fixtures/settings-error/plugin.oxo` for the error.
   In Work (Arbeit), check the localized message in each state and retry the error.
