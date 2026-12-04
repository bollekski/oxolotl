---
type: story
blocked_by: [app-shell/010-head-and-pages]
review: required
---
# Head shows how many agents wait for the user

## Goal
The user sees in every page that agents wait for an answer, and reaches them with one click.

## Context
Design: `docs/designs/app-shell/`, `shell.html`, `shell.css`, `shell.js`; `board.html` shows every state in each theme, language and width. The draft fixes structure, states and texts. The notice appears in `work-map`, `work-list`, `runs` and `settings`; it is absent in `loading`, `empty` and `error`.

Changes: `src/host/plugin-ui/editor-head.ts`, `src/host/plugin-ui/editor.ts`, `src/host/plugin-ui/style.ts`, `src/host/plugin-ui/texts/en.ts`, `src/host/plugin-ui/texts/de.ts`, `test/plugin-ui/editor-head.test.ts`

- The worker already reads the agents of the project's workspaces (`agents.list` in `src/host/plugin-worker/live.ts`), and the map ranks `blocked` and `waiting` as needing the user (`src/host/plugin-ui/map/live-model.ts`). The notice counts the same agents; `agent.status.changed` updates it.
- Orca has no warning color: the notice uses `--orca-primary` with the bell icon and its text.

## Acceptance criteria
- [ ] With n > 0 agents of the project in `blocked` or `waiting`, the head shows the bell, n and "waiting for you" / "warten auf dich"; with 0 it shows nothing
- [ ] An agent changing state updates the count without reopening the editor
- [ ] A click or Enter on the notice opens Runs; its tooltip says so
- [ ] Below 640 CSS pixels the notice shows bell and number, and its accessible name keeps the full text
- [ ] A test counts the waiting agents from an `agents.list` answer with every state
- [ ] `docs/live-check/app-shell-020-waiting-agents.md` names the click steps in English and German, in a light and a dark theme
- [ ] `npm run verify` passes
