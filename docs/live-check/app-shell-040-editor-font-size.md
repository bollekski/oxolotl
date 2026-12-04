# App shell · Editor font size

## English

Deploy with `npm run deploy`. Repeat the check in a light and a dark theme.

1. In Orca **Settings**, search for **Editor font size** and set it to **12 px**.
   Reset the file editor zoom to its default if it has been changed.
2. Open the fixture with
   `orca plugin open local.oxolotl --editor test/fixtures/pipelines/plugin.oxo`.
   Click **Work**, then **List**. This is the loaded work store. Inspect the editor frame's
   computed root font size in DevTools. It should be **12 px**. The tab text uses the system font.
3. Keep the fixture tab open and change the same setting to **16 px**. Return to the tab.
   The root font size should read **16 px**, and the text in the head and the list should be
   larger. Click **Runs** and the settings gear to check their text as well.
4. Click **Work** again. At **1280 CSS pixels** the breadcrumb, view switch, tabs and gear share
   one row. At **320 CSS pixels** the **Work** and **Runs** tabs and gear stay in the top row.
   The last breadcrumb and icon-only view switch sit below. Check for clipped controls and
   horizontal scrolling. Compare the two widths with **Editor font size** set to **16** in the
   [draft board](../designs/app-shell/board.html).
5. In a regular file editor, use Orca's editor zoom control to zoom in once. Return to the
   still-open fixture and check that its root font size is greater than **16 px**. Reset editor
   zoom and check that the size returns to **16 px**. Restore your original setting.

## Deutsch

Mit `npm run deploy` bereitstellen. Die Prüfung in einem hellen und einem dunklen Theme
wiederholen.

1. In Orcas **Einstellungen** nach der **Schriftgröße** des Datei-Editors suchen und
   **12 px** einstellen. Falls der Editorzoom verändert wurde, auf den Standard zurücksetzen.
2. Die Testumgebung mit
   `orca plugin open local.oxolotl --editor test/fixtures/pipelines/plugin.oxo` öffnen.
   **Arbeit** und **Liste** anklicken. Die Liste zeigt den geladenen Work Store. In den
   Entwicklertools die berechnete Schriftgröße des Wurzelelements im Editor-Frame prüfen.
   Sie beträgt **12 px**. Die Tabs verwenden die Systemschrift.
3. Den Tab offen lassen und die Schriftgröße in Orcas Einstellungen auf **16 px** ändern.
   Zum Tab zurückkehren. Die berechnete Schriftgröße beträgt **16 px**. Die Schrift im Kopf
   und in der Liste ist größer. **Läufe** und das Zahnrad anklicken und dort die Schrift prüfen.
4. Wieder **Arbeit** anklicken. Bei **1280 CSS-Pixeln** stehen Pfad, Ansichtswechsel, Tabs und
   Zahnrad in einer Zeile. Bei **320 CSS-Pixeln** bleiben die Tabs **Arbeit** und **Läufe** und
   das Zahnrad oben. Darunter stehen der letzte Pfadeintrag und der Ansichtswechsel als Symbole.
   Auf abgeschnittene Bedienelemente und horizontales Scrollen prüfen. Beide Breiten mit
   **Editor font size** auf **16** im [Entwurf](../designs/app-shell/board.html) vergleichen.
5. In einem regulären Datei-Editor mit Orcas Editorzoom einmal hineinzoomen. Zum weiterhin
   geöffneten Tab zurückkehren. Die berechnete Schriftgröße liegt über **16 px**. Den Editorzoom
   zurücksetzen und erneut **16 px** prüfen. Die ursprüngliche Einstellung wiederherstellen.
