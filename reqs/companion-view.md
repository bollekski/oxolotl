---
type: feature
first_delivered: true
---
# Start a companion beside a running session from the oxolotl window

## Goal
Outside setup and the stages, users forget that the companion exists. A button in the head of the oxolotl window, visible on every page, lets them pick a running agent session and start a companion in a terminal beside it.

## Playback, confirmed by the user on 2026-12-16
- **Today:** the operator offers the companion at setup and at each stage. In any session with the oxolotl skills the user can ask for it, and the agent runs `oxo companion`. That command watches only the calling session and opens a separate terminal. The companion reports each finding with a suggested answer in its own terminal, answers questions there and writes `.companion/findings.md`.
- **Change:** the button "Companion" opens a page that says what the companion does, what it reads and what it costs. There the user picks a running session of the workspace and starts the companion. Its terminal appears beside the session's terminal.
- **Assumption:** users forget the companion outside setup. The user confirmed this from their own use.
- **Unchecked:** whether an agent starts properly in a split Orca terminal. The story `companion-view/010-start-beside-session` checks this first. If it fails, the companion opens in a tab of its own and the button keeps its value.
- **Consequences accepted:** the head carries one more permanent control. The window does not detect a session that already has a companion, so a second start costs twice. An agent that oxolotl starts itself in an Orca split probably does not get the user's Orca settings for new agents, such as its rights.

## Decisions (user, 2026-12-16)
- The companion's terminal stands beside the watched session, not the oxolotl window. Reason: findings, suggested answers and replies are already there, and Orca offers a plugin no way to place its editor beside a terminal (`docs/orca-facts.md`, "Workspaces").
- The start from the window stays, although a sentence in the session does the same: users forget that sentence.
- The entry is a button of its own in the head, not an action on the agents of the map, because it has to stay visible.
- Replaced on 2026-12-16 by `evolution/130-start-coach-orca`: the entry moves into the head's menu "Agents", whose visible label keeps the companion in sight.
- The page offers the companion only. The session's own agent calls the cross-reader, and starting it from the window would mean typing into a running session. This replaces the earlier decision of the same day that both share one page.
- `oxo companion` from within a session opens beside that session too.
- The companion runs on the same agent as the watched session.
- Where the host cannot split, the companion opens in a tab of its own and the window says so.
- The browser served by `oxo ui` knows no sessions, so the button is absent there.
- This feature comes before `runs-list`.

## Out of scope
- Findings inside the oxolotl window, and the window beside a session.
- The cross-reader in the window.
- Detecting or stopping a running companion from the window.

## Design
`docs/designs/app-shell/workspace-list/`: `demo.html`, `list.js`, `list.css`, which load `demo.js`, `texts.js` and `ui.css` from `docs/designs/app-shell/workspace/`. The user approved it on 2026-12-16 as good for now. Scenes that hold: `operator`, `companionError` and `noSession`.

This spec wins where the draft differs:
- The draft reaches the page through the head's "Operator" button. Build a button "Companion" beside it; the operator button keeps today's behavior.
- Leave out the cross-reader, "Show side by side", "Recommended for medium risk" and the scenes `companion`, `finding`, `stopped`, `cross` and `beside`.

## Cut
1. `010-start-beside-session`: the start beside any session, on both hosts, through `oxo companion`.
2. `020-companion-page-orca`: button and page in Orca.
3. `030-companion-page-herdr`: the same in the herdr app.
