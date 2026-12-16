# Run report of agent-settings/020-agents-section

<!-- end-report:start -->
## End report

Settings show and change the agents, in Orca and in the herdr app

- Run: run_67bb786e42d4
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] On both hosts the settings show a section "Agents" with a row each for operator, companion and coach, holding agent, model and effort
  - evidence: test/plugin-ui/editor-head.test.ts finds the rows Operator, Companion and Coach with agent, model and effort; settings/agents.ts and views/agent-preferences.js both draw AgentForm.rows().
- [x] An empty value says what applies instead, for the companion the agent of the watched session; without a companion agent its model and effort cannot be set, and the row says why
  - evidence: test/plugin-ui/editor-head.test.ts checks the watched session's agent as the empty choice and the locked fields in both languages; both views show the reason (agentPreferences.lock). test/plugin-worker/operator.test.ts refuses a model without a companion agent.
- [x] A changed value is saved and the next start from the window uses it; a value changed in Orca's settings or in the file shows here
  - evidence: test/plugin-worker/operator.test.ts saves, launches with the new values and reads an external edit. test/plugin-ui/editor-head.test.ts "reads the open section Agents again when the page is read again" covers Orca; the herdr view asks again every 5 s (REFRESH_MS), its form tested in test/herdr-app/settings-view.test.ts.
- [x] In the herdr app, saving keeps every other entry of `settings.json` and creates the file when it is missing; an unusable file is left unchanged
  - evidence: test/host-contracts/user-folders.test.ts: creates the file, keeps other entries, leaves unusable files untouched, saves past a crashed save's leftover and keeps a linked file a link.
- [x] A value that cannot be read or saved names the cause and the next step and keeps the input
  - evidence: test/plugin-ui/editor-head.test.ts: a refused save shows the cause and keeps the input, also after a reload. test/herdr-app/settings-view.test.ts: a failed read keeps the draft. texts agentPreferences.error and settingFault name the next step.
- [x] The section says that the values hold for all projects, and names the place of the other settings: in Orca in the words Orca shows, in the herdr app the path of the file
  - evidence: texts agentPreferences.help names all projects; test/plugin-ui/editor-head.test.ts checks Settings › Plugins › oxolotl in both languages, test/herdr-app/settings-view.test.ts the path of settings.json.
- [x] The section works with the keyboard and at 320 px width, in German and English, on both hosts
  - evidence: Mechanical checks only: native controls in Orca, a reload updates fields in place and a save returns the focus (test/plugin-ui/editor-head.test.ts); KeyCursor in herdr (test/herdr-app/form-keys.test.ts). At 320 px SETTINGS_CSS wraps with auto-fit and min(100%,180px), the herdr fields stack. de.ts is typed with the keys of en.ts.
- [x] `herdr-app check` passes on the mod
  - evidence: herdr-app check passed on a fresh copy of the mod with the bridge built from the reviewed code.
- [x] `skills/oxo-operator/possibilities.md` names the way to choose these agents
  - evidence: skills/oxo-operator/possibilities.md, first row: Settings › Agents on both hosts; the copies in .claude/skills and .agents/skills are identical.

### Worker points

- choice (build): Beide Ansichten teilen Formular und Startvalidierung. Speichern schreibt nur geänderte Felder. — Externe Änderungen an anderen Feldern bleiben erhalten.
- choice (build): Ohne eigenen Companion-Agenten bleiben gespeicherte Modell- und Effort-Werte erhalten und inaktiv. — Die Startregeln ignorieren diese Werte und eine spätere Auswahl kann sie wieder nutzen.
- action (build): Die Agenten-Einstellungen auf beiden Hosts bei 320 px per Tastatur abnehmen. — Die UI-Regeln sehen die visuelle Abnahme durch den Nutzer vor. Die automatischen Prüfungen decken Logik und Bedienelemente ab.
- choice (review): No live-check file and no screenshots; the live-check criterion stays removed from the story — You gave this instruction during the run, and the uncommitted .claude/rules/ui.md and ui-herdr-app.md say the same
- choice (review): Saving settings.json writes through a symbolic link and uses a unique temporary file instead of a fixed .tmp that also served as a lock — A leftover .tmp of a crashed save blocked every later save; two saves at the same moment are no longer refused, the last one wins
- action (review): Try Settings › Agents once in Orca and in the herdr app, in German and English, at 320 px and by keyboard — Only mechanical checks ran; nobody has seen the section drawn
- action (review): Run npm run deploy in a terminal of the herdr app — The deploy ran outside that app, so its installed pane still lacks the new section

### Changed tests

- test/herdr-app/host.test.ts: changed, 1 lines removed, 6 added
- test/herdr-app/settings-view.test.ts: changed, 0 lines removed, 38 added
- test/host-contracts/user-folders.test.ts: changed, 0 lines removed, 28 added
- test/plugin-ui/editor-head.test.ts: changed, 0 lines removed, 61 added
- test/plugin-worker/companion.test.ts: changed, 1 lines removed, 9 added
- test/plugin-worker/operator.test.ts: changed, 0 lines removed, 39 added
- test/ui-facade/compose.test.ts: changed, 1 lines removed, 6 added

### Tasks

- task_18abe54fcb16 agent-settings/020-agents-section build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 94085 tokens | Output: 14887 tokens | Cache read: 4343144 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 733387 ms | User messages: 1
- task_681489cd0b8f agent-settings/020-agents-section review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 36 tokens | Output: 20569 tokens | Cache read: 1733787 tokens | Cache write: 165331 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 544781 ms | User messages: 0
<!-- end-report:end -->
