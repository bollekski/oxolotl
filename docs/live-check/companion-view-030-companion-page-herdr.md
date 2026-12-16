# Companion in the herdr app

Use a disposable copy of `test/fixtures/basic` with its hidden files. Initialize Git there and
open the folder as a space in herdr. From a terminal in that space run
`node /absolute/path/to/oxolotl/dist/host/cli/main.js init` from the current build. Reopen
**oxolotl** from the palette. Starting the operator or companion runs a real agent and costs
tokens. Use test material you agree to share and close those terminals after the check.

Compare the [Orca page](companion-view-020-companion-page-orca.md) and the
[draft](../designs/app-shell/workspace-list/demo.html) scenes `operator`, `noSession` and
`companionError`. The [feature](../../reqs/companion-view.md) specifies the separate button
and the single action. Use the app's English and German environment locales (restart with
`LANG=en_US.UTF-8` or `LANG=de_DE.UTF-8`, with LC_ALL and LC_MESSAGES unset).

1. On List, Runs, Settings, Pipelines and Start, find the eye and **Companion**. At 320 px it
   shares the second line with the location. Click it, then use Left and Right with pane focus
   to leave and return. Type "companion" in the palette: it offers **oxolotl**.
2. With no running agent, check **Reading the running sessions … / Laufende Sessions werden
   gelesen …** and its spinner on first entry, then **No session running / Keine Session läuft**.
   To hold loading on Linux, pause only this fixture's `oxo ui` process with
   `kill -STOP <pid>` after List connects and before first opening Companion. Resume it with
   `kill -CONT <pid>`. Check the explanation of transcript access, project records, cost and
   consent. Click **Start operator / Operator starten**. Its session should appear selected.
3. Start another agent in this space and reopen the pane with both running. Neither session
   should be selected. Check both titles and agent names. **Start companion / Companion starten**
   stays disabled until you choose a row: click it, or highlight it with Up, Down or Tab and press
   Enter or Space. Enter on a row only chooses; it starts nothing. Wait five seconds. The selection
   stays. Highlight Start and press Enter, or click it once. At 320 px the page scrolls to the
   outcome. Check progress, then the success message and the
   matching agent beside the chosen terminal. If splitting is unavailable, check the separate
   tab and its explanation. Close the companion.
4. Choose a session and exit its agent. Immediately click Start before the next refresh.
   Look for the ended-session message and the instruction to choose again. If the row already
   disappeared, repeat with another session. Leave one agent running and check preselection.
5. For a read error, end only the fixture's `oxo ui` server while Companion is visible.
   Check **Running sessions not readable / Laufende Sessions nicht lesbar**, the cause and
   next step. Click **Read again / Erneut lesen**. Reopen the pane to restart the server.

Repeat the visual checks in both languages and light and dark themes at 320 px and full width.
Use the [review checklist](../herdr-ui-guide.md#review-checklist). Check focus, selection and
status without relying on color, aligned rows and spacing, one primary action, readable wrapped
copy, full titles on hover and vertical scrolling only. Compare the structure with the draft
and flag anything redundant.
