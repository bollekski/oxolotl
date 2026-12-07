# Run report of release-1/030-map/110-start-dialog-design

<!-- end-report:start -->
## End report

Bring the Start dialog into line with the approved design

- Run: run_5fa91e033f02
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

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

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_8570f10f2219 release-1/030-map/110-start-dialog-design build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.2-sol | Effort: medium | Input: 119990 tokens | Output: 23659 tokens | Cache: 7019264 tokens | Cost: not available (agent did not report costs) | Duration: 660272 ms | User messages: 0
- task_c4bdfa7b6bf8 release-1/030-map/110-start-dialog-design review-codex (completed) | Step: review-codex | Role: verify | Agent: codex | Model: gpt-6.2-sol | Effort: medium | Input: 102784 tokens | Output: 9064 tokens | Cache: 3099904 tokens | Cost: not available (agent did not report costs) | Duration: 316776 ms | User messages: 0
<!-- end-report:end -->
