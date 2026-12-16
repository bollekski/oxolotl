# Runs · Cards in one list, the run beside it, in Orca

Run `npm run deploy` in the main checkout. Compare with the scenes `runs`, `sort`, `report`, `loading`,
`empty` and `error` of the [draft](../designs/app-shell/workspace-list/demo.html). The feature spec
(`reqs/runs-list.md`) names where the page differs from it. Steps 1 to 5 need a project with a running
and a finished run; starting a run costs tokens.

## English

Repeat steps 1, 3, 4, 6 and 7 in a light and a dark theme.

1. Run `orca plugin open local.oxolotl --editor .oxolotl/plugin.oxo` and click **Runs**. Two groups
   with counts appear, **In progress** above **Finished**, the newest run first in each. Each card names
   the run, its state and its start. A running card also names its current task, how many tasks
   are done, and shows one bar per task. A stopped, unknown or unreadable run stands under **Finished**.
2. Leave the page open until a run ends and close its coordinator's terminal. Within about 5 seconds
   its card moves to **Finished** and both counts change.
3. At 800 pixels of editor width or more, click a card. The run opens on the right and its card is
   marked. Scroll the list, then click another card: the list keeps its position. **×** or Esc
   closes the run and the list stands alone.
4. Below 800 pixels, click a card. The run takes the place of the list. **‹ All runs** or Esc
   returns to the list, with the focus on that run's card.
5. Check an open run: tasks with their states, worker points, hook actions, and the facts at the end.
   **Show terminal** appears while the coordinator's terminal is open, **Merge** on a finished run in a
   worktree that is not merged. While only the open terminal prevents the merge, a line says so. The
   page shows no question, no proposal of the coach and no earlier answer.
6. Open each fixture with `orca plugin open local.oxolotl --editor <file>` and click **Runs**:
   - `test/fixtures/page-loading/plugin.oxo` stays on **Reading runs …**.
   - `test/fixtures/without-settings/plugin.oxo` says that no run exists yet and offers **Compose run**.
   - `test/fixtures/unlisted-workspace/plugin.oxo` shows **Runs unreadable** with cause and next step.
     **Read again** asks once more and returns to the same error.
7. At 320 pixels, use the keyboard only: Tab to a card, Enter, Tab through the run, Esc. The focus ring
   stays visible and the page scrolls vertically only.

## Deutsch

Orca auf Deutsch stellen. Die Schritte 1, 3, 4, 6 und 7 im hellen und im dunklen Theme wiederholen.

1. `orca plugin open local.oxolotl --editor .oxolotl/plugin.oxo` ausführen und **Läufe** anklicken. Zwei
   Gruppen mit Anzahl erscheinen, **In Arbeit** über **Abgeschlossen**, jeweils der neueste Lauf zuerst.
   Jede Karte nennt den Lauf, seinen Zustand und seinen Start. Eine laufende Karte nennt auch den
   aktuellen Task und wie viele fertig sind, mit einem Balken je Task. Ein angehaltener,
   unbekannter oder nicht lesbarer Lauf steht unter **Abgeschlossen**.
2. Die Seite offen lassen, bis ein Lauf endet, und das Terminal seines Koordinators schließen. Nach
   etwa 5 Sekunden wandert die Karte zu **Abgeschlossen**, beide Zahlen ändern sich.
3. Ab 800 Pixeln Editorbreite eine Karte anklicken. Der Lauf öffnet sich rechts, seine Karte ist
   markiert. Die Liste scrollen und eine andere Karte anklicken: Die Liste bleibt, wo sie war. **×**
   oder Esc schließt den Lauf, die Liste steht allein.
4. Unter 800 Pixeln eine Karte anklicken. Der Lauf steht anstelle der Liste. **‹ Alle Läufe** oder Esc
   führt zurück, der Fokus liegt auf der Karte dieses Laufs.
5. Einen offenen Lauf prüfen: Tasks mit Zuständen, Punkte der Worker, Hook-Aktionen und am Ende die
   Fakten. **Terminal zeigen** steht da, solange das Terminal des Koordinators offen ist, **Mergen** bei
   einem fertigen, noch nicht gemergten Lauf in einem Worktree. Verhindert nur das offene Terminal den
   Merge, sagt das eine Zeile. Die Seite zeigt keine Frage, keinen Vorschlag des Coachs und keine
   frühere Antwort.
6. Jede Testumgebung wie oben öffnen und **Läufe** anklicken:
   - `test/fixtures/page-loading/plugin.oxo` bleibt bei **Läufe werden gelesen …**.
   - `test/fixtures/without-settings/plugin.oxo` sagt, dass es noch keinen Lauf gibt, und bietet **Lauf
     zusammenstellen** an.
   - `test/fixtures/unlisted-workspace/plugin.oxo` zeigt **Läufe nicht lesbar** mit Ursache und nächstem
     Schritt. **Erneut lesen** fragt noch einmal und zeigt denselben Fehler.
7. Bei 320 Pixeln nur mit der Tastatur: Tab bis zu einer Karte, Eingabe, Tab durch den Lauf, Esc. Der
   Fokusring bleibt sichtbar, die Seite scrollt nur vertikal.
