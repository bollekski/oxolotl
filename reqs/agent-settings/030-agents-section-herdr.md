---
type: story
blocked_by: [agent-settings/020-agents-section-orca]
disposition: ready-for-agent
---
# Settings show and change the agents, in the herdr app

## Goal
In the herdr app the user sees and changes the same values as in Orca, without editing a file.

## Context
- Decisions: feature `agent-settings`.
- The native settings are `src/host/herdr-app/mod/views/settings.js`. The mod sends the same facade requests as the HTML page (`.claude/rules/ui-herdr-app.md`).
- The values lie in the user's `settings.json`, which `src/host/user-settings.json/index.ts` only reads today.
- Design: deliberately without design (user, 2026-12-16); the section built by `agent-settings/020-agents-section-orca` is the model.
- Size: one native section and the write to one file, which fits a session.

## Acceptance criteria
- [ ] The settings show the section "Agents" with the same rows, texts and rules as in Orca
- [ ] A changed value is written to the user's `settings.json`, keeps every other entry, and creates the file when it is missing
- [ ] An unusable file is left unchanged, and the section names the file, the cause and the next step
- [ ] The section names the path of the file as the place of the other settings
- [ ] Every control is reachable by mouse and by a key, and the section works in a pane 320 px wide, in German and English
- [ ] `herdr-app check` passes on the mod
- [ ] `docs/live-check/agent-settings-030-agents-section-herdr.md` holds the click steps for the user
