---
type: story
disposition: ready-for-human
---
# Choose the epic or feature to filter by without reading a long list

## Goal
The user narrows the board to an epic or feature quickly, also in a project with many of them.

## Context
Source: the user on seeing the built board, 2026-12-17. The filter was a flat list and hard to read. Since `556c44b` each feature stands indented under its epic, as in the draft; the user expects to need another solution in the long run.

- Start in a session with the user: draw the draft first (`.claude/rules/ui-drafts.md`) and commit it under `docs/designs/board/` once approved. Then add the `Design:` line here and replace the proposal below with the decision.
- Proposal, not decided: a search field over a tree of epics and features that hides those whose work is all delivered and shows them on request.
- The filter stands in `toolbar` of `src/host/plugin-ui/board/page.ts`. The herdr app gets its board with `board/080-board-herdr`; settle in the session whether this change reaches it too.

## Acceptance criteria
- [ ] The user has approved a draft of the filter, committed under `docs/designs/board/`, and the criteria below match it
- [ ] The user finds an epic or feature by typing part of its title
- [ ] Each feature is shown under its epic
- [ ] Epics and features without open work stay out of the first view and can be reached
- [ ] The filter works by keyboard and at 320 CSS pixels, in English and German
- [ ] `npm run verify` passes
