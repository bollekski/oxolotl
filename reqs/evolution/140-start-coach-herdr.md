---
type: story
blocked_by: [evolution/130-start-coach-orca]
refs: [docs/evolution.md]
disposition: ready-for-agent
review: required
---
# The head's "Agents" menu starts operator, companion and coach, in the herdr app

## Goal
In the herdr app the user starts each agent at their side from the same menu as in Orca.

## Context
- Decisions: `evolution/130-start-coach-orca`.
- The head is `paneHead` in `src/host/herdr-app/mod/shell.js`. It has a button "Companion" today and none for the operator, so the menu adds that start. `views/operator.js` already sends `operator.launch`.
- A floating list is drawn with `Popup` (`docs/herdr-facts.md`). The mod sends the same facade requests as the HTML page (`.claude/rules/ui-herdr-app.md`).
- Design: deliberately without design (user, 2026-12-16); the menu built by `evolution/130-start-coach-orca` is the model.
- Size: one head control and one settings section over finished requests and texts, which fits a session.

## Acceptance criteria
- [ ] On every page the head shows one button "Agents" that opens a menu with operator, companion and coach and the same sentences as in Orca; the button "Companion" is gone
- [ ] "Operator" starts the operator, "Companion" opens the companion page, "Coach" starts a coach session in the herdr app; each shows its start until it is done or failed
- [ ] Evolution off, a waiting proposal or candidate, an invalid setting and a refused start show the same texts and next steps as in Orca
- [ ] The settings show the section "Evolution" with the same content as in Orca
- [ ] The menu and each entry are reachable by mouse and by a key or the palette
- [ ] The menu works in a pane 320 px wide, in German and English
- [ ] `herdr-app check` passes on the mod
- [ ] `docs/live-check/evolution-140-start-coach-herdr.md` holds the click steps for the user
