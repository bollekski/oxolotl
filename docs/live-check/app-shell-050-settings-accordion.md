# App shell · Settings accordion

Run `npm run deploy` in the main checkout. In Orca, repeat the four states in English and German,
in a light and a dark theme, at editor viewport widths of 320, 900 and 1280 CSS pixels. Open each
fixture as a folder workspace. If Orca opens its empty marker in the enclosing repository,
copy the fixture outside that repository and use the copy's absolute marker path. For Loading,
keep the final three path components `test/fixtures/page-loading`. Click the
**Settings / Einstellungen** gear in each fixture. At 320 px, scroll to the last section and
through the pipeline fields. Check that the editor scrolls vertically and that long paths, choices
and commands fit. Use Tab and Shift+Tab between controls, then Enter and Space on section headers.
The focus ring stays on the header, and the header reports whether its section is expanded.

1. **Loading / Lädt.** Open
   `orca plugin open local.oxolotl --editor test/fixtures/page-loading/plugin.oxo`.
   The marker holds the loading state. Check **Reading project settings … /
   Projekteinstellungen werden gelesen …** and the placeholders underneath.
2. **Empty / Leer.** Open
   `orca plugin open local.oxolotl --editor test/fixtures/without-settings/plugin.oxo`.
   Check **Set up this project / Projekt einrichten**, the explanation, and the local backend
   with undetermined size and risk. In a disposable copy, click **Set up with operator /
   Mit Operator einrichten** and check for the setup session and launch feedback.
3. **Error / Fehler.** Open
   `orca plugin open local.oxolotl --editor test/fixtures/settings-error/plugin.oxo`.
   Check **Could not read the project settings / Projekteinstellungen nicht lesbar**.
   The message gives the source file and cause. Click **Read again / Erneut lesen**.
   The unchanged fixture returns to the same error.
4. **Content / Inhalt.** Open
   `orca plugin open local.oxolotl --editor test/fixtures/stages/plugin.oxo`.
   Check **Project / Projekt**, **Stages / Stufen**, **Gates**, **Skills**, **Pipelines** and **Evolution** in
   order with all sections collapsed. The fixture has a local backend, undetermined size and
   risk, one of three stages reached, zero verify commands, manual merge approval, six skill
   assignments and one pipeline. Evolution is off at autonomy level 2.
   - Open **Project**, then **Stages**. Project closes, and Stages shows stage 1 reached, stages
     2 and 4 open, and their mapped skills. In a disposable copy, remove the `stage-2` and
     `stage-4` skill assignments to use the bundled skill. Start each open stage and check
     that the operator prompt names the bundled skill and stage number. Activate the Stages
     header again to close it.
   - In the copy, set `verify` to `{"verify": "npm run verify"}` in
     `.oxolotl/oxolotl.json`. Check the updated gate count and open **Gates** to inspect the
     command, the manual merge mode and both source paths. Open **Skills** to inspect the mapping.
   - Open **Pipelines** and confirm the pipeline selector, coordinator and step setups, and
     **Create pipeline / Pipeline anlegen**. Close and reopen the editor while Pipelines is
     selected to check that the saved entry opens it directly. Click the gear to reset the
     accordion. Open **Pipelines** again, edit a Model field, collapse Pipelines, and reopen it.
     The edit remains. Use **Discard changes / Änderungen verwerfen** to restore the saved
     value. Edit again and use **Save / Speichern** in the disposable copy. Check the saved
     value after reopening the section. Click **Create pipeline** to check the operator prompt.
   - To exercise the selector with several entries, open
     `orca plugin open local.oxolotl --editor test/fixtures/pipelines/plugin.oxo`.
     The summary counts three pipeline entries. Switch from `default` to `wrong-kind`
     and back. The unusable pipeline shows its cause in the editor.
   - In the disposable stages copy, edit a Model field again. Break the JSON in
     `.oxolotl/oxolotl.json` while Settings is open. Check that the error identifies the
     malformed file. Restore the JSON and click **Read again** if the watch has not recovered
     yet. The reopened pipeline editor shows the pending Model edit.
