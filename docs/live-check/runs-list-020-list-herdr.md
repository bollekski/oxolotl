# Runs · Cards in one list, the run beside it, in the herdr app

Use a project that has run before, best with a running and a finished run; starting a run costs tokens.
From a terminal of the herdr app in that project run
`node /absolute/path/to/oxolotl/dist/host/cli/main.js init` from the current build (`npm run build`).
Open **oxolotl** from the palette and click **Runs**. Compare with the scenes `runs`, `sort`, `report`,
`loading`, `empty` and `error` of the [draft](../designs/app-shell/workspace-list/demo.html) and with the
[Orca page](runs-list-010-list-orca.md). The feature spec (`reqs/runs-list.md`) names where the page
differs from the draft. This layout replaces the one in
[the first check of native Runs](portable-views-120-native-runs.md).

The app has no language setting: start it with `LC_ALL=en_US.UTF-8` or `LC_ALL=de_DE.UTF-8`. Widths are
those of the pane at zoom 100 %; at 120 % the pane needs 1248 window pixels for 1040.

## English

Repeat steps 1, 3, 4, 6 and 7 in a light and a dark theme (**Settings › Look**).

1. Two groups with counts appear, **In progress** above **Finished**, the newest run first in each. Each
   card names the run, its state and its start. A running card also names its current task, how many
   tasks are done, and shows one bar per task. A stopped, unknown or unreadable run stands under
   **Finished**. Groups, order and states match the page in Orca on the same project.
2. Leave the view open until a run ends and close its coordinator's terminal. Within about 5 seconds its
   card moves to **Finished** and both counts change.
3. At 1040 px or more, click a card. The run opens on the right and its card is marked. Scroll the list,
   then click another card: the list keeps its position. **×** or Esc closes the run.
4. Below 1040 px, click a card. The run takes the place of the list. **‹ All runs** or Esc returns to the
   list, with the focus on that run's card. Widen the pane while a run is open: the list comes back
   beside it.
5. Check an open run: tasks with their states, worker points, hook actions, and the facts at the end.
   **Show terminal** stands there while the coordinator's terminal is open and brings its tab forward.
   **Merge** stands on a finished run in a worktree that is not merged; click it on a run whose branch you
   want merged and read the outcome above the tasks. While only the open terminal prevents the merge, a
   line says so.
6. States: the section "Loading and error fixtures" of
   [the first check of native Runs](portable-views-120-native-runs.md) makes each one in a copy of
   `test/fixtures/run`.
   - Loading: **Reading runs …** with a spinner.
   - Empty: **No run in this project yet.** with **Compose run**, which opens the composition.
   - Error: **Runs unreadable** with cause, next step and **Read again**. It shows after two failed reads
     when runs were in sight before, so after up to 10 seconds. Restore the file and press **Read again**.
7. At 320 px, use the keyboard only. Down moves to the first card and on, Up back, Enter opens the run.
   There Up, Down, Page Up, Page Down, Home and End scroll, Tab reaches **All runs**, **Show terminal** and
   **Merge**, Enter works them, Esc returns. The focused card has a thicker frame. The view scrolls
   vertically only, and a long task keeps its step in sight; resting on it shows the whole ID and title.

Then go through the [review checklist](../herdr-ui-guide.md#review-checklist) at 320 px and at full width.

## Deutsch

Die Schritte 1, 3, 4, 6 und 7 im hellen und im dunklen Theme wiederholen (**Settings › Look**).

1. Zwei Gruppen mit Anzahl erscheinen, **In Arbeit** über **Abgeschlossen**, jeweils der neueste Lauf
   zuerst. Jede Karte nennt den Lauf, seinen Zustand und seinen Start. Eine laufende Karte nennt auch den
   aktuellen Task und wie viele fertig sind, mit einem Balken je Task. Ein angehaltener, unbekannter oder
   nicht lesbarer Lauf steht unter **Abgeschlossen**. Gruppen, Reihenfolge und Zustände gleichen der Seite
   in Orca im selben Projekt.
2. Die Ansicht offen lassen, bis ein Lauf endet, und das Terminal seines Koordinators schließen. Nach etwa
   5 Sekunden wandert die Karte zu **Abgeschlossen**, beide Zahlen ändern sich.
3. Ab 1040 px eine Karte anklicken. Der Lauf öffnet sich rechts, seine Karte ist markiert. Die Liste
   scrollen und eine andere Karte anklicken: Die Liste bleibt, wo sie war. **×** oder Esc schließt den Lauf.
4. Unter 1040 px eine Karte anklicken. Der Lauf steht anstelle der Liste. **‹ Alle Läufe** oder Esc führt
   zurück, der Fokus liegt auf der Karte dieses Laufs. Das Pane bei offenem Lauf verbreitern: Die Liste
   steht wieder daneben.
5. Einen offenen Lauf prüfen: Tasks mit Zuständen, Punkte der Worker, Hook-Aktionen und am Ende die Fakten.
   **Terminal zeigen** steht da, solange das Terminal des Koordinators offen ist, und holt dessen Tab nach
   vorn. **Mergen** steht bei einem fertigen, noch nicht gemergten Lauf in einem Worktree; bei einem Lauf
   anklicken, dessen Branch gemergt werden soll, und das Ergebnis über den Tasks lesen. Verhindert nur das
   offene Terminal den Merge, sagt das eine Zeile.
6. Zustände: Der Abschnitt "Loading and error fixtures" der
   [ersten Prüfung der nativen Läufe](portable-views-120-native-runs.md) stellt jeden in einer Kopie von
   `test/fixtures/run` her.
   - Laden: **Läufe werden gelesen …** mit Spinner.
   - Leer: **Noch kein Lauf in diesem Projekt.** mit **Lauf zusammenstellen**, das die Zusammenstellung
     öffnet.
   - Fehler: **Läufe nicht lesbar** mit Ursache, nächstem Schritt und **Erneut lesen**. Waren vorher Läufe
     zu sehen, erscheint er nach zwei gescheiterten Lesungen, also nach bis zu 10 Sekunden. Die Datei
     wiederherstellen und **Erneut lesen** drücken.
7. Bei 320 px nur mit der Tastatur: Pfeil ab geht zur ersten Karte und weiter, Pfeil auf zurück, Eingabe
   öffnet den Lauf. Dort scrollen Pfeil auf und ab, Bild auf und ab, Pos1 und Ende. Tab erreicht **Alle
   Läufe**, **Terminal zeigen** und **Mergen**, Eingabe betätigt sie, Esc führt zurück. Die fokussierte
   Karte hat einen dickeren Rahmen. Die Ansicht scrollt nur vertikal, und ein langer Task behält seinen
   Schritt im Blick; beim Verweilen erscheinen die ganze ID und der Titel.

Danach die [Checkliste](../herdr-ui-guide.md#review-checklist) bei 320 px und in voller Breite durchgehen.
