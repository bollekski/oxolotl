# Live check for native Runs

## English

1. Copy `test/fixtures/run` to a fresh disposable folder, including its hidden files. Initialize
   Git there, open a space in that folder, and run `oxo init` from its terminal. Commit the
   fixture if you want to test a run in a new worktree. Run
   `herdr-app check ~/.config/herdr-app/mods/oxolotl`, or use `$HERDR_APP_HOME/mods/oxolotl`
   for an isolated app. Open **oxolotl** from the command palette.
2. **Loading and empty.** Before first opening **Runs**, use the FIFO below in this
   fresh fixture. On **Runs**, look for **Reading runs …** with a spinner. Release the read
   from the second shell. The view says that no run exists, that the last ten appear here,
   and offers **Compose run**. Tab and Enter open it.
3. **Content.** With the search field focused, Tab and Enter select **Ready story**. The selection
   and the preconditions update. Try **Read Ready story** and **Back**. Choose the default
   pipeline, turn **Create worktree** off, and choose **Start run**. This starts the configured
   coordinator for the disposable project. Check that the run is selected and shows the
   start, state, pipeline, checkout, runner ID, and the build and verify tasks in order.
   In the space's shell, run `oxo run ready <runner-id> --json` and check for the build task.
   Tab or Shift+Tab moves between actions, Enter activates the focused action, and Escape
   leaves the reader or composition. **Show terminal** brings the coordinator's tab forward
   when it belongs to the space.
4. **Error.** Back up the fixture's state file, then replace it with a document whose project
   is the same absolute path and whose `entries` is `{"runs":false}`. **Runs unreadable**
   shows the invalid index and **Try again**. Restore the backup and try again. The run
   and its tasks return.
5. In **Settings › Look**, repeat with **Graphite** under Dark and **Paper** under Light.
   At about 320 px of pane width the list and details stack. Scroll down to the last task
   and check that all controls fit without horizontal scrolling.

## Deutsch

1. Kopiere `test/fixtures/run` samt versteckten Dateien in einen frischen Testordner und
   initialisiere Git. Öffne in der Herdr-App einen Space für den Ordner und führe im
   Terminal `oxo init` aus. Committe das Testprojekt, wenn der Lauf einen Worktree bekommen soll.
   Prüfe das Mod mit `herdr-app check ~/.config/herdr-app/mods/oxolotl` oder dem Pfad
   `$HERDR_APP_HOME/mods/oxolotl` für eine isolierte App. Starte die App mit
   `LC_ALL=de_DE.UTF-8` und öffne **oxolotl** über die Befehlspalette.
2. **Laden und leer.** Lege vor dem ersten Öffnen von **Läufe** die unten beschriebene FIFO
   für den frischen Testordner an. Unter **Läufe** erscheint **Läufe werden gelesen …** mit
   Spinner. Lass die FIFO aus einem zweiten Terminal antworten. Die Ansicht meldet, dass
   noch kein Lauf existiert, und bietet **Lauf zusammenstellen**. Tab und Enter öffnen die
   Zusammenstellung.
3. **Inhalt.** Gehe vom Suchfeld mit Tab zum ersten Arbeitspunkt **Ready story** und wähle ihn
   mit Enter aus. Prüfe Auswahl und Startbedingungen. Öffne den Arbeitspunkt zum Lesen und
   gehe zurück. Wähle die Standard-Pipeline, schalte **Worktree anlegen** aus und starte den
   Lauf. Im Detail des gewählten Laufs stehen Startzeit, Zustand, Pipeline, Checkout, Runner-ID
   sowie Build und Verify in dieser Reihenfolge. `oxo run ready <Runner-ID> --json` im Terminal
   des Space zeigt den Build-Task. Tab und Umschalt+Tab bewegen den Fokus, Enter betätigt
   die Aktion, Escape verlässt Leser oder Zusammenstellung. **Terminal zeigen** holt den
   Tab der Koordination nach vorn, wenn er zum Space gehört.
4. **Fehler.** Sichere die Zustandsdatei der Fixture und ersetze sie durch ein Dokument mit
   demselben absoluten Projektpfad und `{"runs":false}` als `entries`. Prüfe den Lesefehler
   mit Ursache und Wiederholungsaktion. Stelle die Sicherung wieder her und lade erneut.
   Lauf und Tasks erscheinen wieder.
5. Wiederhole die Schritte im hellen **Paper** und im dunklen **Graphite** unter
   **Settings › Look**. Verkleinere das Pane auf etwa 320 px. Liste und Detail stehen untereinander,
   und der letzte Task ist durch vertikales Scrollen erreichbar.

## Loading and error fixtures

In the fresh fixture's terminal on Linux, find the file that the UI server reads.
Use the same state folder as the UI server and the fixture's canonical Git root.

```sh
project=$(git rev-parse --show-toplevel)
hash=$(printf %s "$project" | sha256sum | cut -c1-16)
state_file="${XDG_STATE_HOME:-$HOME/.local/state}/oxolotl/${project##*/}-$hash.json"
mkdir -p "$(dirname "$state_file")"
test ! -e "$state_file" && mkfifo "$state_file"
```

With **Runs / Läufe** showing the spinner, supply an empty index from another terminal with
the same variables. Remove the FIFO so that later polls read normally.

```sh
jq -n --arg project "$project" '{project: $project, entries: {}}' > "$state_file"
test ! -p "$state_file" || rm "$state_file"
```

Use the same path for the error check after a run writes the file. Replace only this disposable
fixture's data and restore its backup after the check.

In the 095 scaffold, the server terminal starts without a `herdr.space` label. The runner
then starts the coordinator without a space, and **Show terminal** cannot reveal its tab even
when the app reports success. For this fixture, before starting the run, use
`hc ls --label "oxo.ui=$project"` to find the UI server and `herdr-app status` to find the
space ID. Set `hc label <server-terminal> herdr.space=<space-id> >/dev/null` in the fixture.

Observed with herdr-app 0.1.20 and hc 0.1.23. The captures under `/tmp/pv120-live/` include
`loading.png`, `empty-final.png`, `keyboard-final.png`, `error.png`, `content-final.png`,
`narrow.png`, `german-paper.png`, and `german-coordinator.png`. The real Herdr runner
started `run_25fe04f9` and registered it in the facade index and the run store. The
coordinator was a local stand-in so that no prompt went to an agent service.
