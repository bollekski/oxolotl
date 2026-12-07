---
type: story
blocked_by: [release-1/030-map/060-run-start]
disposition: ready-for-agent
review: required
---
# Bring the Start dialog into line with the approved design

## Goal
Start a session or pipeline run from the selected work item in a compact dialog that reveals step settings on demand.

## Context
Changes: `src/host/plugin-ui/start/dialog.ts`, `src/host/plugin-ui/start/parts.ts`, `src/host/plugin-ui/start/css.ts`, `src/host/plugin-ui/texts/en.ts`, `src/host/plugin-ui/texts/de.ts`, `test/plugin-ui/start-model.test.ts`, `docs/live-check/release-1-030-map-110-start-dialog-design.md` (new).

Design: `docs/designs/release-1/030-map/060-run-start/`, `Start-dialog.html`, `board.html`. Use the approved dialog from commit `689398e`. The two Start artboards in the same folder belong to the delivered run-start story.

The Start dialog already launches sessions and runs. Keep the existing launch and prerequisites contracts, remembered choices, and the actions for Direct change and Stage. The draft's example controls for choosing pipeline agents and editing the coordinator illustrate the layout. Pipeline roles display their configured agent, and the editable fields follow the current per-run overrides. Single sessions use the existing agent, model and effort controls.

## Acceptance criteria
- [ ] The work item's Start entry opens a dialog with its ID and title. Session and Pipeline use the compact mode selector in the draft. Direct change still starts the operator, and Stage still opens Settings at Stages.
- [ ] Session puts the template and editable prompt before the agent, model and effort controls. Applying a template fills the prompt, and the worktree choice and Start session action use the existing session behavior.
- [ ] Pipeline shows a pipeline selector and compact rows for the coordinator and configured steps, including the fix step when present. Each row summarizes its effective agent, model and effort. Editable settings appear from collapsed rows on demand, and ordinary step switches work independently of expansion.
- [ ] Pipeline loading, empty and unreadable states, a session without available agents, and prerequisite checks in progress or blocked each show the corresponding feedback. The start action is enabled only when the current request can start.
- [ ] Once submitted, a start shows progress and prevents duplicate submission. Success closes the dialog and keeps the existing result notice and run link where applicable. Failure explains the cause and next step and preserves the user's inputs for a retry.
- [ ] At 320 CSS pixels the dialog scrolls vertically, with no horizontal overflow. Keyboard users can choose the mode, expand rows and leave the dialog before submitting via Cancel or Escape, with focus restored to the opener. Text comes from the English and German modules and colors come from Orca theme tokens.
- [ ] The live-check file gives Orca click steps and fixtures for the states on the board, in both languages and light and dark themes, at 320 and 900 CSS pixels.
- [ ] `npm run verify` passes.
