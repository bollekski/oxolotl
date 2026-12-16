---
type: story
blocked_by: [agent-settings/010-launch-values]
disposition: ready-for-agent
---
# Settings show and change the agents, in Orca

## Goal
In Orca the user sees and changes agent, model and effort of operator, companion and coach without looking for the plugin's settings.

## Context
- Decisions: feature `agent-settings`.
- The settings page is `src/host/plugin-ui/settings/page.ts`; its sections open one at a time.
- `UserSettings` (`src/host/user-settings.contract/index.ts`) only reads. Orca writes a plugin's own setting with `settings.set`.
- Design: deliberately without design (user, 2026-12-16); it uses the look of the existing sections.
- Size: one section, one read and one write request, with texts and tests, which fits a session.

## Acceptance criteria
- [ ] The settings show a section "Agents" with a row each for operator, companion and coach, holding agent, model and effort
- [ ] An empty value says what applies instead, for the companion the agent of the watched session
- [ ] A changed value is saved and the next start from the window uses it; a value changed in Orca's settings shows here
- [ ] Without a companion agent, its model and effort cannot be set, and the row says why
- [ ] A value that cannot be read or saved names the cause and the next step and keeps the input
- [ ] The section says that the values hold for all projects, and names where Orca keeps the plugin's other settings, in the words Orca shows
- [ ] The section works with the keyboard and at 320 px width, in German and English
- [ ] `skills/oxo-operator/possibilities.md` names the way to choose these agents
- [ ] `docs/live-check/agent-settings-020-agents-section-orca.md` holds the click steps for the user
