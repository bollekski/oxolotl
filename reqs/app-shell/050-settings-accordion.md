---
type: story
blocked_by: [app-shell/010-head-and-pages]
review: required
---
# Settings show project details in an accordion

## Goal
See the effective project settings at a glance and open the details or actions for one section in place.

## Context
Changes: `src/host/plugin-ui/settings/page.ts`, `src/host/plugin-ui/editor.ts`, `src/host/plugin-ui/editor-navigation.ts`, `src/host/plugin-ui/texts/en.ts`, `src/host/plugin-ui/texts/de.ts`, `test/plugin-ui/editor-head.test.ts`, `docs/live-check/app-shell-050-settings-accordion.md` (new).

Design: `docs/designs/app-shell/050-settings-accordion/`, `settings.html`, `settings.css`, `settings.js`, `texts.js`, `board.html`. The board shows the approved accordion across states, languages, themes and widths. The sample values illustrate the layout.

Reuse the project settings read, operator actions and pipeline editor in `src/host/plugin-ui/`. The summaries describe effective settings. Keep backend contracts and operator launch behavior; the draft simulates the launch and save.

## Acceptance criteria
- [ ] Settings lists Project, Stages, Gates, Skills and Pipelines in that order. Their summaries show backend, size and risk; reached and chosen stages; verify gates and merge approval; skill assignments; and the available pipeline count, respectively. Values come from the project, including defaults and unset values.
- [ ] Opening Settings from the gear starts with all sections collapsed. The saved Pipelines entry opens directly with Pipelines expanded. Opening a section closes the previously open section, and activating the open header collapses it.
- [ ] Expanded sections show the current project values, stage states and effective skills, gate commands or merge modes with their sources, and skill mappings. The setup action and the start action for each open stage use the existing operator flow.
- [ ] Pipelines opens the existing pipeline editor in place. Selecting, editing, saving, discarding and creating pipelines remain available. Collapsing and reopening the section preserves unsaved edits.
- [ ] Loading, empty, error and content are distinguishable. An uninitialized project shows defaults and offers setup. A read error names the known cause, offers a retry and preserves any pending edits.
- [ ] Section buttons announce their expanded state, work by keyboard and show visible focus. The view fits 320 CSS pixels without horizontal scrolling and uses the English and German text modules and Orca theme colors.
- [ ] `docs/live-check/app-shell-050-settings-accordion.md` lists the Orca click steps and fixtures for the four states, both languages, light and dark themes, and 320, 900 and 1280 CSS pixels.
- [ ] `npm run verify` passes.
