---
type: story
blocked_by: [runs-list/020-list-herdr, runs-list/030-compose-orca]
disposition: ready-for-agent
review: required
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
- [ ] `docs/herdr-facts.md` states, with version and date, whether and how a list is reordered by dragging
- [ ] The selection is reordered by dragging, and the order on release is the order of the run
- [ ] Reordering also works without a mouse, by a key or the buttons the view has today
- [ ] The view offers the same scope as the page in Orca, with the same preview, preconditions and notes on missing review
- [ ] The runs that start are those of the preview
- [ ] A failed start names its cause and keeps the selection
- [ ] The view works in a pane 320 px wide, in German and English
- [ ] `herdr-app check` passes on the mod
- [ ] `docs/live-check/runs-list-040-compose-herdr.md` holds the click steps for the user
