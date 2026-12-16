# Compose run in the herdr app

Use a disposable copy of `test/fixtures/run` in a new Git repository. Copy
`reqs/010-ready.md` to `reqs/050-independent.md` and change its heading to
**Independent story**. In the fixture's herdr terminal, run
`node /absolute/path/to/oxolotl/dist/host/cli/main.js init` from the current build
(`npm run build`). Commit the fixture. Open **oxolotl** from the palette, then **Runs**.

Compare with [scene start](../designs/app-shell/workspace-list/demo.html) and
[Compose run in Orca](runs-list-030-compose-orca.md). Each grip also has
move buttons in herdr. Use `LC_ALL=en_US.UTF-8` and `LC_ALL=de_DE.UTF-8` when launching
the app. Repeat the checks at full width and 320 px at 100% zoom, in **Settings › Look**
with Graphite and Paper. A successful start uses tokens. Do step 8 once.

1. Click **Compose run** / **Lauf zusammenstellen**. Watch the offer load. Search for
   a missing title, clear the search and check the empty selection's instructions.
   The offer sits beside the selection at full width and above it at 320 px.
2. Select **Ready story**, **Independent story**, **Blocked story**. Open the document
   icon on a story and return with Esc. **This starts** / **Das startet** shows these
   three titles in order on branch `run/010-ready`.
3. Drag the grip of **Blocked story** above **Ready story** and release. The preview
   explains the missing prerequisite and the start is disabled. Tab to the same grip
   and press Down. Try both arrow buttons with Enter; at the end of the list the focus goes to the grip. Restore the original order.
   Expand the met conditions with **Show** / **Zeigen**, then collapse them.
4. Select **Parallel**. Check two branches, one for **Ready story** with **Blocked story**
   and one for **Independent story**. The button says **Start runs** / **Läufe starten**.
   Turn off **Create worktree** / **Worktree anlegen** and check for one run in the
   current checkout. Turn it back on.
5. Turn off **verify** for **Independent story**. **Without review** / **Ohne Review**
   names it and the start stays available. Restore the step. Check the pipeline chooser,
   then open **Parameters** / **Parameter**. Inspect the agent, model and effort per step.
   Set **Max work items** / **Höchstens Work Items** to 1. Only **Ready story** remains
   in the preview. Clear the limit.
6. In the disposable fixture, change the text of the selected ready story without committing.
   Try to start with a worktree. Check **Start failed** / **Start fehlgeschlagen** for
   the cause. The order and settings remain. Undo the fixture edit.
7. Click **Cancel** / **Abbrechen**. Return to the page and repeat the selection using
   Tab, Shift+Tab and Enter. Check the focus ring and vertical scrolling. Apply the
   [review checklist](../herdr-ui-guide.md#review-checklist) to the spacing, aligned rows,
   selection without color, single primary action and all states.
8. With **Parallel** enabled, compare each branch and item in the preview with the runs
   after **Start runs** / **Läufe starten**. Watch the busy label, then the first run
   opening. Return to the list to inspect the other run.
