# Compose run · A page that shows which runs will start, in Orca

Run `npm run deploy` in the main checkout. Compare with the scene `start` of the
[draft](../designs/app-shell/workspace-list/demo.html). The feature spec (`reqs/runs-list.md`) names
where the page differs from it. Use a project with two stories that do not wait for each other, one
that waits for the first of them, and a todo. Only step 8 starts a run, which costs tokens.

## English

Repeat steps 1, 2, 4 and 7 in a light and a dark theme.

1. Run `orca plugin open local.oxolotl --editor .oxolotl/plugin.oxo`, click **Runs**, then **Compose
   run**. The page takes the place of the list, with the offer on the left and the selection on the
   right. The focus is in the search.
2. Choose the first story, the todo and the waiting story. **This starts** names one run with its
   three work items in order and its branch `run/<first item>`.
3. Turn on **Parallel**. Two runs show: the first story with the one that waits for it, and the todo.
   The button says **Start runs**. Turn off **Create worktree**: one run remains, in **This checkout**
   with its branch. Turn it on again.
4. Drag the waiting story above the first one by its grip. **This starts** names what it waits for
   and what to do, and the start is locked. Move it back with the arrow keys on the grip. No button
   for moving appears.
5. Turn off **verify** for the todo. **Without review** names it and the start stays open. Under
   **Parameters**, set **Max work items** to 1: one run with one item remains. Clear the field.
6. Click the page icon of an entry. Its text takes the place of the selection; Esc returns to the
   icon. Press Esc again: the list is back. Click **Compose run**: the selection is still there.
   Close the editor with the page open and open it again: the page shows the same selection.
   **Cancel** returns to the list and discards the selection.
7. Change the file of a chosen story without committing it and click **Start run** with a worktree.
   **Start failed** names the file, and the selection stays. Undo the change.
8. Click **Start run**. The button says **Starting …**, then the run that started is open. After a
   parallel start, the list holds each run of the preview.
9. At 320 pixels, use the keyboard only: the offer stands above the selection, Tab reaches everything
   from the search to **Start run**, the focus ring stays visible and the page scrolls vertically
   only.
10. Run `orca plugin open local.oxolotl --editor test/fixtures/unlisted-workspace/plugin.oxo`, click
    **Runs**, then **Compose run**. **Offer unreadable** names the cause and offers **Read again**.

## Deutsch

Orca auf Deutsch stellen. Die Schritte 1, 2, 4 und 7 im hellen und im dunklen Theme wiederholen.

1. `orca plugin open local.oxolotl --editor .oxolotl/plugin.oxo` ausführen, **Läufe** und dann **Lauf
   zusammenstellen** anklicken. Die Seite steht anstelle der Liste, links das Angebot, rechts die
   Auswahl. Der Fokus liegt in der Suche.
2. Die erste Story, das Todo und die wartende Story wählen. **Das startet** nennt einen Lauf mit den
   drei Work Items in ihrer Reihenfolge und seinem Branch `run/<erstes Item>`.
3. **Parallel** einschalten. Zwei Läufe stehen da: die erste Story mit der, die auf sie wartet, und
   das Todo. Der Knopf heißt **Läufe starten**. **Worktree anlegen** ausschalten: Ein Lauf bleibt, in
   **Dieser Checkout** mit seinem Branch. Wieder einschalten.
4. Die wartende Story am Griff über die erste ziehen. **Das startet** nennt, worauf sie wartet und was
   zu tun ist, der Start ist gesperrt. Mit den Pfeiltasten am Griff zurückschieben. Es erscheint kein
   Knopf zum Verschieben.
5. **verify** beim Todo ausschalten. **Ohne Review** nennt es, der Start bleibt frei. Unter
   **Parameter** bei **Höchstens Work Items** 1 eintragen: Ein Lauf mit einem Item bleibt. Das Feld
   leeren.
6. Das Seitensymbol eines Eintrags anklicken. Sein Text steht anstelle der Auswahl, Esc führt zum
   Symbol zurück. Noch einmal Esc: Die Liste ist wieder da. **Lauf zusammenstellen** anklicken: Die
   Auswahl steht noch. Den Editor bei offener Seite schließen und wieder öffnen: Die Seite zeigt
   dieselbe Auswahl. **Abbrechen** führt zur Liste und verwirft die Auswahl.
7. Die Datei einer gewählten Story ändern, nicht committen, und mit Worktree **Lauf starten**
   anklicken. **Start fehlgeschlagen** nennt die Datei, die Auswahl bleibt. Die Änderung zurücknehmen.
8. **Lauf starten** anklicken. Der Knopf zeigt **Startet …**, dann ist der gestartete Lauf offen. Nach
   einem parallelen Start enthält die Liste jeden Lauf der Vorschau.
9. Bei 320 Pixeln nur mit der Tastatur: Das Angebot steht über der Auswahl, Tab erreicht alles von der
   Suche bis **Lauf starten**, der Fokusring bleibt sichtbar, die Seite scrollt nur vertikal.
10. `orca plugin open local.oxolotl --editor test/fixtures/unlisted-workspace/plugin.oxo` ausführen,
    **Läufe** und dann **Lauf zusammenstellen** anklicken. Die Meldung nennt die Ursache und bietet
    **Erneut lesen** an.
