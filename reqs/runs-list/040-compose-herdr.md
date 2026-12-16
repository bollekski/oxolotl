---
type: story
blocked_by: [runs-list/020-list-herdr, runs-list/030-compose-orca]
disposition: ready-for-agent
review: required
built: cc1ed967d4b6f35e7d081f0da21e189ab0f53504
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
  - evidence: docs/herdr-facts.md, Dragging a selection. On 2026-12-16 herdr-app 0.1.21 under Xvfb reported B, C, A on release after dragging A past B and C.
- [x] The selection is reordered by dragging, and the order on release is the order of the run
  - evidence: In the native composition under Xvfb I dragged Cart below Pay and Receipt. The preview showed Pay, Receipt, Cart and the captured runs.start items were b, c, a.
- [x] Reordering also works without a mouse, by a key or the buttons the view has today
  - evidence: In herdr-app 0.1.21 Tab and Enter activated the move button. Down twice on the focused number moved Cart from first to last at 320 px.
- [x] The view offers the same scope as the page in Orca, with the same preview, preconditions and notes on missing review
  - evidence: runs-compose-fields.js and compositionView in native/runs.ts use the Orca models. Under Xvfb Parallel changed one run to three, with the branch of each, the met conditions and Ohne Review for Pay.
- [x] The runs that start are those of the preview
  - evidence: test/plugin-worker/runs.test.ts runs.preview compares the preview with started plans for parallel, sequential and checkout starts. test/herdr-app/runs-view.test.ts native Compose run checks the start lock. The test facade received the order shown after dragging.
- [x] A failed start names its cause and keeps the selection
  - evidence: A refused runs.start in the native pane displayed Test refusal, retained Pay, Receipt, Cart and the review exception for Pay, and allowed retry.
- [x] The view works in a pane 320 px wide, in German and English
  - evidence: At 320 px in herdr-app 0.1.21 under Xvfb the English and German selection, steps, preview and start actions fit with vertical scrolling. See docs/live-check/runs-list-040-compose-herdr.md.
- [x] `herdr-app check` passes on the mod
  - evidence: herdr-app 0.1.21 check passed on the mod installed with the built bridge in the isolated app home. npm run verify passed all 1981 tests.
- [x] `docs/live-check/runs-list-040-compose-herdr.md` holds the click steps for the user
  - evidence: docs/live-check/runs-list-040-compose-herdr.md covers the fixture, mouse and keyboard, both languages, themes, widths, failed start and comparison with the started runs.
