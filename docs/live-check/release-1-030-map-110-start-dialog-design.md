# Live check for the work item's Start dialog

Run `npm run deploy` in the main checkout and reload the plugin. Copy
`test/fixtures/run` to a disposable folder. Initialize Git there and commit the
fixture, including its hidden `.oxolotl` directory, so worktree launches can use
the committed items. Open that folder as an Orca workspace, then open its marker
from the folder.

```sh
orca plugin open local.oxolotl --editor plugin.oxo
```

Run the checks for each combination of Orca's English and German interface,
light and dark themes, and editor viewport widths of 320 and 900 CSS pixels.
Compare the states with the [approved board](../designs/release-1/030-map/060-run-start/board.html).
On the List page, open the Tree tab and use the Start action on `010-ready`
unless a step names a different item. Use an installed agent for launch checks.
The fixture's default coordinator uses Claude.

1. **Pipeline and expanded step.** Open Start. The header shows `010-ready` and
   **Ready story**. The segmented control shows **Session** and **Pipeline**.
   The selected `default` pipeline shows its coordinator, build, verify and fix
   rows with agent, model and effort. Expand build and edit its model. Check the
   summary updates while typing and the edit survives collapse and expansion.
   Toggle verify's checkbox and check that its row stays collapsed and build
   stays expanded. The fix row expands and has no checkbox. Turn off both
   ordinary steps and check that **Start run** disables. Re-enable build.
   Expand the disabled verify step and enter an effort with an empty model.
   Start remains available. Turn verify back on and check that Start now asks
   for a model or an empty effort. Clear the effort.
1a. **Agent per role.** Expand the coordinator. It shows an agent select
   followed by model and effort, like every step. Pick another installed agent
   for the coordinator and check that model and effort fall back to the agent's
   defaults and the collapsed summary names the new agent. Do the same for
   build; its model suggestions follow the new agent. Enter an effort without a
   model for the coordinator and check that Start asks for a model for the
   coordinator. Clear it, switch the pipeline and back, and check that the
   picked agents are reset to the pipeline's own. Start the run with a changed
   coordinator agent and check that the coordinator's tab runs that agent.
2. **Session.** Choose **Session**. Select the verify template and check that it
   fills the editable prompt before the agent, model and effort controls. Edit the
   prompt and toggle **Create worktree**. Switch to Pipeline and back and check
   that the prompt and worktree choice are retained. Clear the prompt and check
   that **Start session** disables.
3. **Loading and prerequisites.** Close and reopen Start. Watch for the pipeline
   loading message and then the prerequisite check in progress before **Start
   run** becomes available. To see the transition again, copy
   `.oxolotl/pipelines/default.json` to `.oxolotl/pipelines/second.json`, reopen
   Start and change pipeline. Open Start on `020-blocked` (**Blocked story**).
   The check identifies its dependency on `010-ready` and keeps **Start run**
   disabled, even with the build step switched off. Restore the pipeline
   directory before the next check.
4. **Unreadable and empty.** In the disposable fixture, replace the contents of
   `.oxolotl/pipelines/default.json` with `{` and open Start. Select `default`
   and check that the dialog names the configuration problem, with Start
   disabled. Move the file out of `.oxolotl/pipelines/` and reopen Start. The
   empty message offers Session or adding a pipeline. Switch to Session and
   check that an installed agent can still be selected. Restore the original
   file.
5. **Session without agents.** In a disposable Orca profile, switch off any
   enabled Claude, Codex and Antigravity agents in Orca **Settings → Agents**.
   Verify that `orca agent installed` lists none of those agents. Open Start
   and switch to Session. Check for the no-agent message and disabled
   **Start session**. Restore agent settings before attempting a launch.
6. **Starting, failure and retry.** Edit the title of `reqs/010-ready.md` in
   the disposable Git workspace and leave that change uncommitted. Open Start
   on the edited item, expand build, and change its model to a valid model for
   the configured agent. Leave **Create worktree** checked and click **Start
   run**. While the request is pending, check the progress label and try
   pressing Start again. The refusal explains the uncommitted item and how to
   proceed. The model override, expansion and worktree choice are still there.
   Commit the edited requirement, retry from the same dialog, and check that
   it closes on success. Use the result notice to open the run on the Runs
   page. Repeat with a Session and check for the session notice and new tab.
7. **Keyboard and other actions.** Focus the item's Start button and open it
   with Enter. Tab to the selected mode and switch with the arrow keys. Tab to
   a step and expand it with Enter or Space. At 320 CSS pixels, tab through the
   expanded fields and scroll the dialog vertically. Check that the header,
   fields, checkbox and footer remain within the editor width. Press Escape
   and check focus returns to the item's Start button. If a suggestion list is
   open, the first Escape closes it and the second closes Start. Reopen and leave using
   **Cancel** for the same check. In the disposable workspace, try **Direct
   change** and check for the operator session. Reopen Start and choose
   **Stage** to check that Settings opens on **Stages**.
