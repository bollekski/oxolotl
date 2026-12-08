# Live check for the Herdr look kit

## English

1. Use the Herdr mod from this build and open **oxolotl** from the command palette in each of
   the four disposable projects below. Use the app's **Settings → Look** to select **Graphite**
   in Dark appearance and **Paper** in Light appearance. Check at full pane width and at
   320 px with zoom at 100%. Hide the sidebar if needed.
2. **Content.** In the unmodified copy of `test/fixtures/run`, Work shows the map. At full
   width the location, Map/List, Work/Runs and actions share a single row. At 320 px, the
   location and icon-only Map/List sit on the second row of the same head. Verify the current
   tab and segment by their surfaces and text when ignoring color. Click **List**, **Map**,
   **Runs**, **Work**, and the settings gear. Use Tab and Enter to repeat. The settings page
   opens Pipelines from its **Pipelines** action. The play icon opens Start. Hover the status
   dot to read the connection state. With a waiting agent, the bell and count open Runs.
   The body starts directly with the selected view.
3. **Empty.** In a new Git repository without an oxolotl configuration, Work says **No work
   in this project yet** and explains what belongs there. **Set up** opens project Settings.
4. **Error.** In a second copy of the fixture, set `type: misspelled` in
   `reqs/010-ready.md`. Work names the read failure and the bad file. Check that the reason
   fits at 320 px. Restore `type: story` and choose **Reload** if the map has not refreshed.
5. **Loading.** In a fresh copy of the fixture, use the FIFO below. Click **Runs** and look
   for **Reading runs …** and the spinner. Release the read. The empty Runs view appears.
6. In each state and at both widths, check leading edges, visible selection, the next action,
   and access to the bottom by vertical scrolling. Compare the head with the app-shell draft
   and review [the checklist](../herdr-ui-guide.md#review-checklist).

## Deutsch

1. Verwende das Herdr-Mod aus diesem Build und starte die App mit `LC_ALL=de_DE.UTF-8`.
   Öffne **oxolotl** über die Befehlspalette in jedem der vier Testprojekte.
   Wähle in **Settings → Look** im dunklen Modus **Graphite**,
   im hellen **Paper**. Prüfe bei 100 % Zoom mit voller Pane-Breite und bei 320 px. Blende
   bei Bedarf die Seitenleiste aus.
2. **Inhalt.** In der unveränderten Kopie von `test/fixtures/run` zeigt **Arbeit** die Karte.
   Bei voller Breite stehen Ort, Karte/Liste, Arbeit/Läufe und Aktionen in einer Zeile.
   Bei 320 px stehen Ort und die Symbole für Karte und Liste in der zweiten Zeile desselben
   Kopfbereichs. Erkenne den gewählten Tab und die gewählte Ansicht auch ohne Farbe. Klicke
   **Liste**, **Karte**, **Läufe**, **Arbeit** und das Zahnrad. Wiederhole mit Tab und Enter.
   **Pipelines** öffnet sich aus den Einstellungen, **Starten** über das Wiedergabesymbol.
   Fahre über den Statuspunkt, um den Verbindungszustand zu lesen. Wenn ein Agent wartet,
   öffnen Glocke und Zahl die Läufe. Unter dem Kopf beginnt direkt die gewählte Ansicht.
3. **Leer.** In einem neuen Git-Repository ohne oxolotl-Konfiguration erklärt **Arbeit**,
   welche Einträge später erscheinen. **Einrichten** öffnet die Projekteinstellungen.
4. **Fehler.** Setze in einer zweiten Kopie der Fixture `type: misspelled` in
   `reqs/010-ready.md`. **Arbeit** nennt den Lesefehler mit der betroffenen Datei. Prüfe
   den Umbruch bei 320 px. Stelle `type: story` wieder her und wähle **Neu laden**, falls
   die Karte noch nicht aktualisiert wurde.
5. **Laden.** Lege die FIFO unten in einer frischen Kopie der Fixture an. Klicke auf
   **Läufe** und prüfe **Läufe werden gelesen …** und den Spinner. Lass die FIFO
   antworten. Danach erscheint die leere Ansicht.
6. Prüfe in jedem Zustand und bei beiden Breiten die linken Kanten, die sichtbare Auswahl,
   die nächste Aktion und das vertikale Scrollen. Vergleiche den Kopf mit dem Entwurf und
   gehe die [Checkliste](../herdr-ui-guide.md#review-checklist) durch.

## Loading fixture and captures

Initialize Git in each disposable fixture and open a space rooted there. To hold the Runs
read on Linux, run these commands from the fresh loading fixture's Git root before opening
the pane. Use the same state directory as the UI server.

```sh
project=$(git rev-parse --show-toplevel)
hash=$(printf %s "$project" | sha256sum | cut -c1-16)
state_file="${XDG_STATE_HOME:-$HOME/.local/state}/oxolotl/${project##*/}-$hash.json"
mkdir -p "$(dirname "$state_file")"
test ! -e "$state_file" && mkfifo "$state_file"
```

After checking loading, supply the index from a second shell using the same variables.
Replace the FIFO with a regular file before polling resumes.

```sh
if test -p "$state_file"; then
  jq -n --arg project "$project" '{project: $project, entries: {}}' > "$state_file"
  rm "$state_file"
fi
```

The native `herdr-app shot` captures from this build are under `/tmp/oxo-150/shots/`.
Names encode state, width and theme. The isolated window was 1280 px wide for the full-width
captures and 336 px wide for the 320 px pane, with 8 px of app chrome on each side.
