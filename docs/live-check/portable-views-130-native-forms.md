# Live check for the native form views

Story portable-views/130-native-forms: Pipelines, Settings and Start in oxolotl's pane.

## Fixture

Copy `test/fixtures/run` with its hidden files to a disposable folder, run `git init` there and
commit. Open a space in that folder, run `oxo init` in its terminal and open **oxolotl** from
the command palette.

## English

1. **Settings.** The page shows **Set up with operator** and the groups Project, Stages, Gates
   and Skills. No group is called Appearance. Click **Gates**: it lists `npm test`,
   `npm run lint` and the merge approval, each with its file. Open another group; Gates closes.
2. **Pipelines.** The coordinator and each step show agent, model and effort. Type `opus` as
   the model of `build` and choose **Save**. The foot names `.oxolotl/steps/build.md`, and that
   file holds `model: opus`. Quit the app and open it again: the model is still there. Type an
   effort without a model: **Save** locks and says why. **Discard changes** restores the form.
3. **Start.** In the Map or the List choose **Start** on **Ready story**. Switch **What to
   start** to Session, pick agent, model and effort, and choose **Start session**.
4. The session opens in a new tab of the space.
5. **Failed start.** Fill the form again. Run `hc ls --label "oxo.ui=$PWD"` and `hc kill` that
   terminal, then choose **Start session**. **Not started** shows the cause and the next step,
   and all inputs stay.
6. **Keyboard.** In each of the three views, Tab and Shift+Tab or the arrows move the highlight,
   Enter or Space work a control or open a list, Escape shuts a list or leaves a text field.
   While a text field has the keyboard, the arrows move the text cursor.

## Deutsch

Starte die App mit `LC_ALL=de_DE.UTF-8`.

1. **Einstellungen.** **Mit Operator einrichten**, darunter Projekt, Stufen, Gates und Skills,
   keine Gruppe für das Erscheinungsbild. **Gates** zeigt Befehle und Merge-Freigabe.
2. **Pipelines.** Ändere das Modell eines Schritts und speichere. Die Schrittdatei enthält das
   Modell, auch nach einem Neustart der App. Ein Effort ohne Modell sperrt das Speichern.
3. **Starten.** Wähle in Karte oder Liste **Starten** an **Ready story**, stelle **Was starten**
   auf Session und starte mit Agent, Modell und Effort.
4. Die Session öffnet in einem neuen Tab des Space.
5. **Fehlstart.** Beende den `oxo ui`-Server wie oben und starte. Ursache und nächster Schritt
   erscheinen, die Eingaben bleiben.
6. **Tastatur.** Wie im englischen Schritt 6.

## Empty pipelines

1. **herdr app.** Move `.oxolotl/pipelines/` of the fixture away and open **Pipelines**. Under
   **Create pipeline** the view shows **No pipelines configured.** and says that a pipeline names
   the steps of a run and that the operator creates one. In German: **Keine Pipelines
   festgelegt.** Write `{` into a restored `default.json`: **Pipelines unreadable** with the
   cause. Restore the file: the form returns without a reload.
2. **Orca.** Copy `test/fixtures/pipelines` to a disposable folder, delete
   `.oxolotl/pipelines/` there and run
   `orca plugin open local.oxolotl --editor <folder>/plugin.oxo`. Open **Settings**, then
   **Pipelines**: the same two texts and **Create pipeline**, in English and German, light and
   dark.

## Themes and width

Repeat steps 1 to 3 with **Graphite** (dark) and **Paper** (light). Split the tab until the
pane is about 320 px wide: everything wraps and scrolls vertically only.

## States

| View | Empty | Error | Loading |
| --- | --- | --- | --- |
| Settings | move `.oxolotl/oxolotl.json` away: **Set up this project** | write `{` into that file: the cause and **Read again** | FIFO in place of that file |
| Pipelines | move `.oxolotl/pipelines/` away: **No pipelines configured.** | put a file in place of `.oxolotl/pipelines/`, or write `{` into `default.json` | FIFO in place of `.oxolotl/pipelines/default.json` |
| Start | open **Start** without an entry: **No entry to start** | write `{` into the UI state file, then start on an entry | FIFO in place of the UI state file |

Restore every file after its check. Reopen the oxolotl tab before a loading or empty check, so
the view reads anew. The UI state file is
`${XDG_STATE_HOME:-$HOME/.local/state}/oxolotl/<folder name>-<hash>.json`.

For a loading state, move the file aside and run `mkfifo <file>`, open the view, look for the
spinner, then `cat <saved file> > <file>` and move the saved file back.

## What was checked without a person

The empty state, the error of a broken pipeline file and the return to content were seen in
screenshots in a second herdr-app 0.1.21 instance, in English and dark. The Orca step and the
German text of the empty state were not seen live.

herdr-app 0.1.21 with hc 0.1.23 on 2026-12-08, in an isolated instance with its own core under
`xvfb-run`. Clicks cannot be injected, so a temporary command in the installed copy of the mod
called the views' own methods.

- Seen in screenshots: content of all three views in English and German, dark and light; about
  320 px; a saved model in the step file and after an app restart; a started session
  (`claude --model opus --effort high`, a local stand-in, no agent service); the failed start;
  the empty states of Settings and Start; the error states of all three views.
- After merging the fix of the server's space label: the List's own start method opened the
  dialog, and the started session appeared as a new tab of the space.
- Not checked live: the three loading states, mouse, keyboard, and Start from the Map.
