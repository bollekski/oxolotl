---
type: story
disposition: ready-for-human
built: bd4c0f36e41465e2698130e4e330642feb3d6b7a
---
# Draft of the board, the queue and the run settings

## Goal
The user has approved a draft that the stories of this feature can build from.

## Context
Start here in a fresh session with the user: read the feature `board` (decisions and open questions), `.claude/rules/ui-drafts.md` and `.claude/rules/ui.md`, then draw the draft as HTML with the user. The user's model for the structure is the board of their project famOS; ask for the screenshot if the look is unclear.

The draft goes to `docs/designs/board/` with a `board.html` that shows every state per theme, language and width side by side. Existing drafts under `docs/designs/app-shell/` hold the head bar, the list and the settings accordion into which the new parts go.

## Acceptance criteria
- [x] The draft shows the board with cards open, blocked, waiting in the queue, working with their steps, marked in both strengths with the reason, in a group, and done
  - evidence: docs/designs/board/board.html, scenes board, queue, stopped, group, history
- [x] It shows dragging: the target, a refused drop with its reason, the five seconds of undo, the question for the pipeline of a mixed group, and the keyboard way
  - evidence: scenes start, refused, missing, undo, mixed; keyboard handling in moves.js, hint line in board.js; dragging and keys exercised in Chromium
- [x] It shows the stopped queue and how the user lets it go on
  - evidence: scenes stopped and stoppedRun: the affected run holds the button that lets the queue go on
- [x] It shows waiting runs on the page Runs and in composing, and the two run settings
  - evidence: scenes runs, compose, settings, direct
- [x] It shows loading, empty and error, light and dark, in English and German, at 320, 900 and 1280 CSS pixels
  - evidence: scenes loading, empty, error; board.html filters by theme, language and width; all 30 scenes loaded in both languages at the three widths without horizontal overflow
- [x] The open questions of the feature `board` are answered there
  - evidence: reqs/board.md, "Settled with the draft"
- [x] The user has approved the draft, and it is committed under `docs/designs/board/`
  - evidence: approved by the user on 2026-12-17, committed with this story
