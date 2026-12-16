---
type: story
blocked_by: [runs-list/020-list-herdr, runs-list/030-compose-orca]
disposition: ready-for-agent
review: required
built: cc1ed967d4b6f35e7d081f0da21e189ab0f53504
verified: a62dcd441a3599cec28502529b72810b8856f8d1 review
---
# Composing a run shows which runs will start and reorders by dragging, in the herdr app

## Goal
In the herdr app the user composes a run as in Orca, the preview and dragging included.

## Context
- Spec, decisions and deviations from the draft: feature `runs-list`.
- Design: the HTML page built by `runs-list/030-compose-orca`, and `docs/designs/app-shell/workspace-list/` (`demo.html`, `list.js`, `list.css`) with `demo.js`, `texts.js` and `ui.css` from `docs/designs/app-shell/workspace/`; scene `start`.
- Today: `src/host/herdr-app/mod/views/runs-compose.js` and `runs-compose-fields.js`, which reorder with buttons.
- First step: try dragging on a list in the running app. `gpui-kit.d.ts` (app 0.1.21) documents `on_window_mouse_move` for a drag that follows the pointer beyond its element; `on_drop` takes files only. Read, not measured. Record the result in `docs/herdr-facts.md`. If dragging does not work, stop and ask the user: they wanted dragging in all views only if the herdr app can do it.
- Size: one native view over a finished model and texts plus the drag, which fits a session.

## Acceptance criteria
- [x] `docs/herdr-facts.md` states, with version and date, whether and how a list is reordered by dragging
  - evidence: docs/herdr-facts.md, "Dragging a selection": herdr-app 0.1.21, 2026-12-16; review repeated the drag in an isolated app under Xvfb.
- [x] The selection is reordered by dragging, and the order on release is the order of the run
  - evidence: Review in herdr-app 0.1.21 under Xvfb: Blocked story dragged from place 3 to 1 stood first in the selection and in the preview; a release outside the window ended the drag.
- [x] Reordering also works without a mouse, by a key or the buttons the view has today
  - evidence: Review in herdr-app 0.1.21 under Xvfb: Down on the grip and Enter on the arrow button reordered; the review fixed the keyboard focus that was lost when the arrow button went at the end of the list, and Down worked from there.
- [x] The view offers the same scope as the page in Orca, with the same preview, preconditions and notes on missing review
  - evidence: compositionView in src/host/plugin-ui/native/runs.ts and runs-compose-fields.js against compose-picks.ts and compose-preview.ts: same models and parts. Review in herdr-app 0.1.21 saw offer, order, steps, preview, met and missing preconditions; the note on missing review was read in code, seen live by the builder.
- [x] The runs that start are those of the preview
  - evidence: test/plugin-worker/runs.test.ts compares runs.preview with the started plans; test/herdr-app/runs-view.test.ts "native Compose run" holds the start until preview and checks passed. npm run verify: 1981 tests passed.
- [x] A failed start names its cause and keeps the selection
  - evidence: start in src/host/herdr-app/mod/views/runs-compose.js keeps the draft and shows the cause, read in review; seen live by the builder with a refused runs.start, not repeated in the review.
- [x] The view works in a pane 320 px wide, in German and English
  - evidence: Review in herdr-app 0.1.21 under Xvfb: English in a pane of about 324 px, with the new grip icon, without horizontal scrolling. German was seen by the builder before the icon was added, not repeated in the review.
- [x] `herdr-app check` passes on the mod
  - evidence: Review: herdr-app 0.1.21 check printed "check passed" for the mod with the fixes of the review.
- [x] `docs/live-check/runs-list-040-compose-herdr.md` holds the click steps for the user
  - evidence: docs/live-check/runs-list-040-compose-herdr.md, eight steps, updated for the grip.
