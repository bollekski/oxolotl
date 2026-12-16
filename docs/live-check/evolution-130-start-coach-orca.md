# Agents and Evolution in Orca

Use a disposable Git copy of `test/fixtures/stages` as an Orca workspace. Reopen its marker
with `orca plugin open local.oxolotl --editor plugin.oxo` after each edit below. Change keys
in that copy’s `.oxolotl/oxolotl.json`. Repeat in English and German, light and dark themes,
at full width and 320 CSS pixels. Starting an agent uses a real session.

1. On Map, List, Runs and Settings, open **Agents** (**Agenten**) beside the gear. Check
   the three descriptions, visible focus and vertical scrolling. Use Enter, Up, Down,
   Home and End. Escape returns to **Agents**. Tab leaves the menu. Choose **Operator**
   and check its terminal. Choose **Companion** and check its page and the same menu.
2. Set `evolution` to `"off"`. **Coach** explains that Evolution is off and offers
   **Set up with operator** (**Mit Operator einrichten**). Select it and check the setup prompt.
3. Try `"on-demand"`, `"after-run"` and `{"threshold":5}`, with `autonomy` set to 2 then 3.
   Open **Settings** (**Einstellungen**) and expand **Evolution**. Check the trigger, count
   when applicable and autonomy level. No terminal opens.
4. With on-demand enabled choose **Agents** then **Coach**. Look for **Starting coach …**
   (**Coach wird gestartet …**), then success and the coach terminal. Reopen the menu
   during launch and check that another start is unavailable.
5. Add `.oxolotl/evolution/proposals/rule.md` containing a sentence. Check that **Coach**
   shows the path and directs you to answer in its terminal. Enter starts nothing. Remove
   the file. Repeat with a copy of a step in `.oxolotl/evolution/steps/`.
6. Set `autonomy` to 4. Check the cause and remedy in **Agents** and **Evolution**. Restore
   2, open the menu, then change it to 4 before pressing **Coach**. The launch fails below
   the header with the reason and next step. Restore 2.
7. Run `oxo ui` in the copy and open its address. **Agents** has no **Companion** entry.
