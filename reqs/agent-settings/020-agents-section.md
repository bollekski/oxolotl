---
type: story
blocked_by: [agent-settings/010-launch-values]
disposition: ready-for-agent
review: required
built: b1953d48908d093c75699243084aa651d3434500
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
  - evidence: test/plugin-ui/editor-head.test.ts checks all three rows. Both views render AgentForm.rows() through settings/agents.ts and views/agent-preferences.js.
- [x] An empty value says what applies instead, for the companion the agent of the watched session; without a companion agent its model and effort cannot be set, and the row says why
  - evidence: test/plugin-ui/editor-head.test.ts checks watched-session fallback and locked fields in both languages. test/plugin-worker/operator.test.ts rejects a locked model.
- [x] A changed value is saved and the next start from the window uses it; a value changed in Orca's settings or in the file shows here
  - evidence: test/plugin-worker/operator.test.ts saves and launches, then reads an external change. test/herdr-app/settings-view.test.ts checks refresh with a draft.
- [x] In the herdr app, saving keeps every other entry of `settings.json` and creates the file when it is missing; an unusable file is left unchanged
  - evidence: test/host-contracts/user-folders.test.ts checks creation, merging an external edit and leaving invalid JSON, arrays and null untouched.
- [x] A value that cannot be read or saved names the cause and the next step and keeps the input
  - evidence: test/plugin-ui/editor-head.test.ts injects a denied save. test/herdr-app/settings-view.test.ts injects a failed read and checks draft preservation. Both views use AgentForm and localized recovery text.
- [x] The section says that the values hold for all projects, and names the place of the other settings: in Orca in the words Orca shows, in the herdr app the path of the file
  - evidence: test/plugin-ui/editor-head.test.ts checks the all-projects summary and plugin path. test/herdr-app/settings-view.test.ts checks the settings file path.
- [x] The section works with the keyboard and at 320 px width, in German and English, on both hosts
  - evidence: test/plugin-ui/editor-head.test.ts exercises English and German controls. settings/page.ts uses auto-fit and wrapping at 320 px. Native controls stack vertically and use KeyCursor covered by test/herdr-app/form-keys.test.ts. Mechanical checks only.
- [x] `herdr-app check` passes on the mod
  - evidence: herdr-app check passed on the installed test copy /tmp/oxo-agents-IytJEM/mods/oxolotl after npm run verify built the bridge.
- [x] `skills/oxo-operator/possibilities.md` names the way to choose these agents
  - evidence: skills/oxo-operator/possibilities.md lists Settings › Agents on both hosts. init refreshed both copies.
