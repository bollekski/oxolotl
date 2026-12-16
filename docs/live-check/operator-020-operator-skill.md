# Live check: operator/020-operator-skill

Run `npm run deploy` in the main checkout first. Open the editor of this repository with
`orca plugin open <plugin-key> --editor .oxolotl/plugin.oxo`. Check each step in English and
German (Orca's UI language) and in a light and a dark theme.

1. **Head button on every page.** Open Work (map and list), Runs, Settings and Pipelines in turn.
   Open **Agents** (**Agenten**) beside the gear. Check the operator description and repeat at
   320 px with the keyboard. Escape returns focus to the menu button.
2. **Launch feedback.** Choose **Agents** then **Operator**. Below the head appears "Starting operator…"
   ("Operator wird gestartet …"), then "Operator started." ("Operator gestartet."); the entry is
   unavailable during the start. A terminal opens with `/operator When the skill
   calls oxo, …`; the agent asks what you want and names questions about flows, project state,
   direct change and new pipeline.
3. **Launch failure.** In the plugin settings, set the operator agent to an agent that is not
   installed and choose **Agents** then **Operator**. The red notice below the head names the cause and the next
   step, as on the Settings page. Restore the setting.
4. **Direct change.** Open an entry's Start dialog. The action reads "Direct change"
   ("Direkte Änderung"). Clicking it opens a terminal with `/operator Carry out a direct change to
   the project; ask me what to change. …`.
5. **New pipeline.** On the Pipelines page, click "+". A terminal opens with `/operator Create a
   new pipeline with me. …`; the agent interviews you for the pipeline.
6. **Flow question.** In any agent session of the project, ask "What happens after an unmet
   verdict?". The agent invokes `operator`, answers with fix rounds and the user's choices, and
   changes no file (`git status` stays as it was).
