---
type: story
blocked_by: [release-1/030-map/060-run-start]
disposition: ready-for-agent
review: required
built: 4aadcf2d8f40dc45fe0aa1d5f1f330e6b76c4a3f
verified: ec907a9e5c7b193ce05330966863f9fa155cc1b5 review-codex
---
# Bring the Start dialog into line with the approved design

## Goal
Start a session or pipeline run from the selected work item in a compact dialog that reveals step settings on demand.

## Context
Changes: `src/host/plugin-ui/start/dialog.ts`, `src/host/plugin-ui/start/parts.ts`, `src/host/plugin-ui/start/css.ts`, `src/host/plugin-ui/texts/en.ts`, `src/host/plugin-ui/texts/de.ts`, `test/plugin-ui/start-model.test.ts`, `docs/live-check/release-1-030-map-110-start-dialog-design.md` (new).

Design: `docs/designs/release-1/030-map/060-run-start/`, `Start-dialog.html`, `board.html`. Use the approved dialog from commit `689398e`. The two Start artboards in the same folder belong to the delivered run-start story.

The Start dialog already launches sessions and runs. Keep the existing launch and prerequisites contracts, remembered choices, and the actions for Direct change and Stage. The draft's example controls for choosing pipeline agents and editing the coordinator illustrate the layout. Pipeline roles display their configured agent, and the editable fields follow the current per-run overrides. Single sessions use the existing agent, model and effort controls.

Addendum (2026-12-07, user decision): the agent selects of the draft are no longer illustration. The coordinator and every step, the fix step included, pick their agent per run beside model and effort, and the run keeps that choice for its fix rounds and its merge.

## Acceptance criteria
- [x] The work item's Start entry opens a dialog with its ID and title. Session and Pipeline use the compact mode selector in the draft. Direct change still starts the operator, and Stage still opens Settings at Stages.
  - evidence: Headless Chromium exercised the item heading, radio mode selection, Direct change operator launch, and the navigation callback. editor.ts opens Settings at Stages.
- [x] Session puts the template and editable prompt before the agent, model and effort controls. Applying a template fills the prompt, and the worktree choice and Start session action use the existing session behavior.
  - evidence: Headless Chromium checked prompt templates and editable prompts before agent fields, and session launch with the entered prompt and worktree off. start-model.test.ts checks remembered choices.
- [x] Pipeline shows a pipeline selector and compact rows for the coordinator and configured steps, including the fix step when present. Each row summarizes its effective agent, model and effort. Editable settings appear from collapsed rows on demand, and ordinary step switches work independently of expansion.
  - evidence: Headless Chromium checked the coordinator, build, verify and fix rows, override summaries while typing, and the independent step switch. start-model.test.ts checks the sent setups.
- [x] Pipeline loading, empty and unreadable states, a session without available agents, and prerequisite checks in progress or blocked each show the corresponding feedback. The start action is enabled only when the current request can start.
  - evidence: Headless Chromium exercised pipeline loading, empty and unreadable states, missing agents, and pending and blocked prerequisites. start-model.test.ts checks that a blocked item stays locked with Build off and that an inactive step does not lock the run.
- [x] Once submitted, a start shows progress and prevents duplicate submission. Success closes the dialog and keeps the existing result notice and run link where applicable. Failure explains the cause and next step and preserves the user's inputs for a retry.
  - evidence: Headless Chromium checked the pending lock, refused launch with edits retained, retry, and the run link on success. Transport errors now show the cause alongside the retry instruction.
- [x] At 320 CSS pixels the dialog scrolls vertically, with no horizontal overflow. Keyboard users can choose the mode, expand rows and leave the dialog before submitting via Cancel or Escape, with focus restored to the opener. Text comes from the English and German modules and colors come from Orca theme tokens.
  - evidence: Headless Chromium checked horizontal fit and vertical scrolling at 320 CSS pixels, keyboard mode selection and expansion, Cancel, Escape and focus restoration. All eight language, theme and width combinations passed.
- [x] The live-check file gives Orca click steps and fixtures for the states on the board, in both languages and light and dark themes, at 320 and 900 CSS pixels.
  - evidence: docs/live-check/release-1-030-map-110-start-dialog-design.md gives Orca click steps and fixtures for the approved board states, in English and German, light and dark, at 320 and 900 CSS pixels.
- [x] `npm run verify` passes.
  - evidence: npm run verify passed: editor bundle, typecheck, lint, and all 1,342 tests across 98 files.
