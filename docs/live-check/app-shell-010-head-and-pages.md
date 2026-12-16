# App shell · Head bar and pages

## English

Deploy with `npm run deploy`. Open the fixture with
`orca plugin open local.oxolotl --editor test/fixtures/pipelines/plugin.oxo`.
Repeat all steps in a light and a dark theme at editor widths of 1280, 900 and 320 CSS pixels.

1. Click **Work**, then **Map**. At 1280 and 900 pixels, check the order in one bar: back button
   and breadcrumbs, **Map / List**, **Work**, **Runs** with a count, **Agents**, and the gear. To check nested breadcrumbs, open the repository’s marker with
   `orca plugin open local.oxolotl --editor .oxolotl/plugin.oxo`. In its map, open an entry with
   children, then click the back button to return to its parent. Switch back to the fixture.
2. Click **List**, then **Runs**. Check that the selected Work or Runs tab has an accent underline
   and that the number next to **Runs** matches the run list, including 0 for an empty list.
   Click **Work** again. The List view opens.
3. Click the gear. Check its pressed state and the sections **Project**, **Stages**, **Gates**,
   **Skills**, **Pipelines** and **Evolution**. Click each section. In **Pipelines**, check that the pipeline
   selector and coordinator and step setup fields are available.
4. Close and reopen the editor from **Pipelines**, **Map** and **List** in turn. Check that the
   corresponding section or view reopens. At 320 pixels a stored **Map** opens on **List**, because
   the map needs 640 pixels.
5. At 320 pixels, check that the tabs, **Agents** and gear are on the top row, with the back button, last
   breadcrumb and icon-only view switch below on Work. Check for horizontal scrolling and
   clipped controls. Use Tab, Shift+Tab, Enter and Space to reach and operate the tabs,
   view switch, gear and sections. Check that focus follows the visible order and has a visible
   ring. Check that the view switch's icons have the accessible names **Map** and **List**.

## Deutsch

Mit `npm run deploy` bereitstellen. Die Testumgebung mit
`orca plugin open local.oxolotl --editor test/fixtures/pipelines/plugin.oxo` öffnen.
Alle Schritte im hellen und dunklen Theme bei 1280, 900 und 320 CSS-Pixeln Editorbreite
wiederholen.

1. **Arbeit** und dann **Karte** anklicken. Bei 1280 und 900 Pixeln die Reihenfolge in einer
   Leiste prüfen: Zurück-Schaltfläche und Pfad, **Karte / Liste**, **Arbeit**, **Läufe** mit Zahl, **Agenten**
   und Zahnrad. Für mehrere Pfadebenen den Marker des Repos mit
   `orca plugin open local.oxolotl --editor .oxolotl/plugin.oxo` öffnen. In dessen Karte einen
   Eintrag mit Kindern öffnen und mit der Zurück-Schaltfläche zur Ebene darüber wechseln.
   Anschließend zur Testumgebung zurückkehren.
2. **Liste**, dann **Läufe** anklicken. Prüfen, ob der gewählte Tab **Arbeit** oder **Läufe** in
   der Akzentfarbe unterstrichen ist und die Zahl neben **Läufe** mit der Liste übereinstimmt,
   einschließlich 0 bei einer leeren Liste. Erneut **Arbeit** anklicken. Die Liste öffnet sich.
3. Das Zahnrad anklicken. Den gedrückten Zustand und die Abschnitte **Projekt**, **Stufen**,
   **Gates**, **Skills**, **Pipelines** und **Evolution** prüfen. Jeden Abschnitt anklicken. Unter **Pipelines**
   die Pipeline-Auswahl und die Einstellungsfelder für Koordinator und Schritte prüfen.
4. Den Editor aus **Pipelines**, **Karte** und **Liste** jeweils schließen und erneut öffnen.
   Prüfen, ob der zugehörige Abschnitt oder die jeweilige Ansicht wieder erscheint. Bei 320 Pixeln
   öffnet eine gespeicherte **Karte** auf der **Liste**, weil die Karte 640 Pixel braucht.
5. Bei 320 Pixeln prüfen, ob Tabs, **Agenten** und Zahnrad oben stehen. Unter **Arbeit** stehen die
   Zurück-Schaltfläche, der letzte Pfadeintrag und der Ansichtswechsel als Symbole in der Zeile
   darunter. Auf horizontales Scrollen und abgeschnittene Bedienelemente prüfen. Tabs,
   Ansichtswechsel, Zahnrad und Abschnitte mit Tab, Umschalt+Tab, Eingabe- und Leertaste bedienen.
   Die Reihenfolge und den sichtbaren Fokusring prüfen. Die zugänglichen Namen der Symbole
   im Ansichtswechsel lauten **Karte** und **Liste**.
