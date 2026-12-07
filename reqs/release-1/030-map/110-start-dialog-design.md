---
type: story
blocked_by: [release-1/030-map/060-run-start]
disposition: ready-for-agent
review: required
built: 4aadcf2d8f40dc45fe0aa1d5f1f330e6b76c4a3f
---
# Bring the Start dialog into line with the approved design

## Goal
Start a session or pipeline run from the selected work item in a compact dialog that reveals step settings on demand.

## Context
Changes: `src/host/plugin-ui/start/dialog.ts`, `src/host/plugin-ui/start/parts.ts`, `src/host/plugin-ui/start/css.ts`, `src/host/plugin-ui/texts/en.ts`, `src/host/plugin-ui/texts/de.ts`, `test/plugin-ui/start-model.test.ts`, `docs/live-check/release-1-030-map-110-start-dialog-design.md` (new).

Design: `docs/designs/release-1/030-map/060-run-start/`, `Start-dialog.html`, `board.html`. Use the approved dialog from commit `689398e`. The two Start artboards in the same folder belong to the delivered run-start story.

The Start dialog already launches sessions and runs. Keep the existing launch and prerequisites contracts, remembered choices, and the actions for Direct change and Stage. The draft's example controls for choosing pipeline agents and editing the coordinator illustrate the layout. Pipeline roles display their configured agent, and the editable fields follow the current per-run overrides. Single sessions use the existing agent, model and effort controls.

## Acceptance criteria
- [x] The work item's Start entry opens a dialog with its ID and title. Session and Pipeline use the compact mode selector in the draft. Direct change still starts the operator, and Stage still opens Settings at Stages.
  - evidence: Chromium exercised the labeled work-item dialog, arrow-key mode selection, Direct change's operator request and Stage's navigation callback.
- [x] Session puts the template and editable prompt before the agent, model and effort controls. Applying a template fills the prompt, and the worktree choice and Start session action use the existing session behavior.
  - evidence: Chromium verified template refill, prompt editing and the existing session launch payload with worktree unchecked. start-model.test.ts covers the remembered settings.
- [x] Pipeline shows a pipeline selector and compact rows for the coordinator and configured steps, including the fix step when present. Each row summarizes its effective agent, model and effort. Editable settings appear from collapsed rows on demand, and ordinary step switches work independently of expansion.
  - evidence: Chromium verified the configured coordinator and steps including fix, initially collapsed editable rows, live override summaries and the independent ordinary step checkbox. start-model.test.ts checks sent setups.
- [x] Pipeline loading, empty and unreadable states, a session without available agents, and prerequisite checks in progress or blocked each show the corresponding feedback. The start action is enabled only when the current request can start.
  - evidence: Chromium exercised loading, empty, unreadable, no-agent and blocked states and the disabled start action. start-model.test.ts and start.test.ts cover the empty list and usable session.
- [x] Once submitted, a start shows progress and prevents duplicate submission. Success closes the dialog and keeps the existing result notice and run link where applicable. Failure explains the cause and next step and preserves the user's inputs for a retry.
  - evidence: Chromium exercised pending-start locking, refusal with preserved edits and expansion, retry success and the result notice's run link.
- [x] At 320 CSS pixels the dialog scrolls vertically, with no horizontal overflow. Keyboard users can choose the mode, expand rows and leave the dialog before submitting via Cancel or Escape, with focus restored to the opener. Text comes from the English and German modules and colors come from Orca theme tokens.
  - evidence: Chromium verified layout at 320 and 900 CSS pixels in English and German with Orca light and dark tokens, including keyboard mode selection, expansion, Cancel, Escape and focus restoration.
- [x] The live-check file gives Orca click steps and fixtures for the states on the board, in both languages and light and dark themes, at 320 and 900 CSS pixels.
  - evidence: docs/live-check/release-1-030-map-110-start-dialog-design.md provides Orca clicks and fixture variants using test/fixtures/run/plugin.oxo for both languages, themes and widths.
- [x] `npm run verify` passes.
  - evidence: npm run verify passed: editor bundle, typecheck, lint and all 1,340 tests in 98 files.
