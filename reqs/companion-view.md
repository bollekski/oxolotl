---
type: feature
---
# Choose a session and start a companion beside it from the views

## Goal
From oxolotl's views the user picks the agent session to be watched, starts a companion for it and sees the session and oxolotl with the findings next to each other, as two tabs of the host.

## Context
Design: `docs/designs/app-shell/workspace-list/`, `demo.html`, `list.js`, `list.css`; it loads `demo.js`, `texts.js` and `ui.css` from `docs/designs/app-shell/workspace/`. The user approved it on 2026-12-16 as good for now. Board: `docs/designs/app-shell/workspace-top/board.html`, layout "Eine Liste"; the layouts "Menü oben" and "Mit Seitenmenü" are earlier drafts kept for comparison. Scenes: `operator`, `selectSession`, `companion`, `finding`, `companionError`, `cross`, and `beside` (`workspace/beside.html?layout=list`).

Decided with the user on 2026-12-16:
- This feature comes before `runs-list`.
- The host does the split with its own tabs; oxolotl draws no split of its own.
- Choosing the session and choosing who reads along (companion or cross-reader) share one page.

Known on 2026-12-16:
- `oxo companion` starts a companion for the calling session only; it takes no other session. Origin: `operator/030-operator-offers-companion`.
- The companion writes its findings to `.companion/findings.md` of the watched project (`skills/oxo-companion/SKILL.md`).
- herdr opens the mod as a pane beside a terminal with `pane.split` (`docs/herdr-facts.md`).
- `docs/orca-facts.md` says nothing about a plugin opening a split.

## Next step
1. Measure in Orca whether a plugin can open two tabs side by side, or place its editor beside a terminal, and record the result in `docs/orca-facts.md`.
2. Shape this feature with the user from the result, then cut it into stories for both hosts.

Open:
- What happens on a host that cannot split. The draft shows two tabs one behind the other when space is short.
- Where a view reads the findings from, and which sessions it can list on each host.
