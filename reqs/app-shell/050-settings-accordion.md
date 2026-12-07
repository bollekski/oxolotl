---
type: story
blocked_by: [app-shell/010-head-and-pages]
review: required
built: 30fcad9ce5054800582ee9c9313513a42b51063e
verified: f006fbf2ef709283230c1f6bd535c9821fe07d2b review
---
# Settings show project details in an accordion

## Goal
See the effective project settings at a glance and open the details or actions for one section in place.

## Context
Changes: `src/host/plugin-ui/settings/page.ts`, `src/host/plugin-ui/editor.ts`, `src/host/plugin-ui/editor-navigation.ts`, `src/host/plugin-ui/texts/en.ts`, `src/host/plugin-ui/texts/de.ts`, `test/plugin-ui/editor-head.test.ts`, `docs/live-check/app-shell-050-settings-accordion.md` (new).

Design: `docs/designs/app-shell/050-settings-accordion/`, `settings.html`, `settings.css`, `settings.js`, `texts.js`, `board.html`. The board shows the approved accordion across states, languages, themes and widths. The sample values illustrate the layout.

Reuse the project settings read, operator actions and pipeline editor in `src/host/plugin-ui/`. The summaries describe effective settings. Keep backend contracts and operator launch behavior; the draft simulates the launch and save.

## Acceptance criteria
- [x] Settings lists Project, Stages, Gates, Skills and Pipelines in that order. Their summaries show backend, size and risk; reached and chosen stages; verify gates and merge approval; skill assignments; and the available pipeline count, respectively. Values come from the project, including defaults and unset values.
  - evidence: Review: settings/page.ts orders project, stages, gates, skills, pipelines; summaries() derives backend/size/risk (unset shown as Undetermined), reached of chosen stages, verify count and merge modes, skill count, pipeline count from the worker's settingsView. editor-head.test.ts 'shows effective summaries in order' passes.
- [x] Opening Settings from the gear starts with all sections collapsed. The saved Pipelines entry opens directly with Pipelines expanded. Opening a section closes the previously open section, and activating the open header collapses it.
  - evidence: Review: editorLocation maps the gear to section null and the saved pipelines page to section pipelines; select() keeps one aria-expanded section and toggling the open header sets null. Covered by editor-head.test.ts accordion tests.
- [x] Expanded sections show the current project values, stage states and effective skills, gate commands or merge modes with their sources, and skill mappings. The setup action and the start action for each open stage use the existing operator flow.
  - evidence: Review: projectValues, stageRow (state, effective skill, start action via operatorActions), gateDetails (command or merge mode plus source), skillDetails table; setup and stage start go through operator.action. Tested in editor-head.test.ts.
- [x] Pipelines opens the existing pipeline editor in place. Selecting, editing, saving, discarding and creating pipelines remain available. Collapsing and reopening the section preserves unsaved edits.
  - evidence: Review: mountPipelines stays mounted in pipelineRoot inside the Pipelines panel with selector, save, discard and create; drafts survive collapse because the panel is only hidden. editor-head.test.ts 'keeps an in-progress pipeline edit through collapse and a settings read error' passes.
- [x] Loading, empty, error and content are distinguishable. An uninitialized project shows defaults and offers setup. A read error names the known cause, offers a retry and preserves any pending edits.
  - evidence: Review: loading() notice with role=status, uninitialized notice with defaults and setup action, failure() with cause, next step and Read again; pipeline drafts persist in the mounted editor across fail()/present(). Tests for uninitialized and read error pass.
- [x] Section buttons announce their expanded state, work by keyboard and show visible focus. The view fits 320 CSS pixels without horizontal scrolling and uses the English and German text modules and Orca theme colors.
  - evidence: Review: native button headers with aria-expanded/aria-controls, :focus-visible ring with --orca-ring, all colors via var(--orca-*), a <640px stacked grid and overflow-wrap:anywhere; texts in en.ts and typed de.ts. Live widths stay in the live check.
- [x] `docs/live-check/app-shell-050-settings-accordion.md` lists the Orca click steps and fixtures for the four states, both languages, light and dark themes, and 320, 900 and 1280 CSS pixels.
  - evidence: docs/live-check/app-shell-050-settings-accordion.md names fixtures page-loading, without-settings, settings-error, stages and pipelines (all present), both languages, both themes and 320/900/1280 px, with click steps.
- [x] `npm run verify` passes.
  - evidence: npm run verify passed on 2026-12-07 at a2e8756: build, typecheck, lint and 1355 tests in 98 files.
