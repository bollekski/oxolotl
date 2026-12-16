---
type: story
blocked_by: [agent-settings/010-launch-values]
disposition: ready-for-agent
review: required
built: b1953d48908d093c75699243084aa651d3434500
verified: c9498ad1304de379ce89910636671cf2083161d5 review
---
# Settings show and change the agents, in Orca and in the herdr app

## Goal
On both hosts the user sees and changes agent, model and effort of operator, companion and coach in oxolotl's settings, without looking for the plugin's settings or editing a file.

## Context
- Decisions: feature `agent-settings`.
- One story for both hosts (user, 2026-12-16): they share the requests, texts and rules, and only the drawing and the write differ.
- The settings pages are `src/host/plugin-ui/settings/page.ts` and `src/host/herdr-app/mod/views/settings.js`; their sections open one at a time. The mod sends the same facade requests as the HTML page (`.claude/rules/ui-herdr-app.md`).
- `UserSettings` (`src/host/user-settings.contract/index.ts`) only reads. Orca writes a plugin's own setting with `settings.set`; in the herdr app the values lie in the user's `settings.json` (`src/host/user-settings.json/index.ts`).
- Design: deliberately without design (user, 2026-12-16); it uses the look of the existing sections.
- Size: one read and one write request, two ways to write, one section drawn twice, with shared texts and tests; at the upper end of a session.

## Acceptance criteria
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
