---
type: story
blocked_by: [app-shell/010-head-and-pages]
review: required
built: 3a12e917d2b0eb43615780598c8d63056a7dd7bf
verified: f1385f406b7552d2df4dcebccd48519a8802f53a review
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
- [x] With n > 0 agents of the project in `blocked` or `waiting`, the head shows the bell, n and "waiting for you" / "warten auf dich"; with 0 it shows nothing
  - evidence: Review of 3a12e91: editor-head.ts shows bell, count and localized label and hides at 0 or null; editor-head.test.ts covers en/de and zero; live.test.ts covers project agents and run-worker deduplication.
- [x] An agent changing state updates the count without reopening the editor
  - evidence: mountMap follows work.live on every page, liveChanged calls showWaitingCount; map-live.test.ts drives agent.status.changed through the open frame and checks 0, 1, 0.
- [x] A click or Enter on the notice opens Runs; its tooltip says so
  - evidence: The notice is a native button calling pick("runs"), so Enter activates it; title is texts.shell.waitingHint in en and de; editor-head.test.ts checks both tooltips and routing.
- [x] Below 640 CSS pixels the notice shows bell and number, and its accessible name keeps the full text
  - evidence: style.ts hides .t-waiting-label below 640px, keeping bell and count; aria-label carries the full localized text, checked in editor-head.test.ts.
- [x] A test counts the waiting agents from an `agents.list` answer with every state
  - evidence: test/plugin-worker/live.test.ts answers agents.list with working, waiting, blocked and done and expects waitingAgentCount 2.
- [x] `docs/live-check/app-shell-020-waiting-agents.md` names the click steps in English and German, in a light and a dark theme
  - evidence: docs/live-check/app-shell-020-waiting-agents.md gives the click steps in English and German, each repeated in a light and a dark theme; the named marker files exist.
- [x] `npm run verify` passes
  - evidence: npm run verify exited 0 on e3b52e5: 1163 tests in 93 files passed.
