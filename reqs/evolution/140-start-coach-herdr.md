---
type: story
blocked_by: [evolution/130-start-coach-orca]
refs: [docs/evolution.md]
disposition: ready-for-agent
review: required
built: 7414b0835f4a3f3e6e288a5d393372363059e7f5
verified: e41fe25ebe774f456ae90452a9de3f97739cef1b micha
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
- [x] On every page the head shows one button "Agents" that opens a menu with operator, companion and coach and the same sentences as in Orca; the button "Companion" is gone
  - evidence: src/host/herdr-app/mod/shell.js: paneHead draws AgentsMenu on every page in both layouts and has no Companion button. test/herdr-app/agents.test.ts checks label and the three sentences in English and German.
- [x] "Operator" starts the operator, "Companion" opens the companion page, "Coach" starts a coach session in the herdr app; each shows its start until it is done or failed
  - evidence: test/herdr-app/agents.test.ts checks operator.launch, the switch to the companion page, coach.launch, and the coach's pending, started and failed feedback. Review: agents.js feedback() draws operatorFeedback and the coach's state in the head; views/companion.js draws its own start.
- [x] Evolution off, a waiting proposal or candidate, an invalid setting and a refused start show the same texts and next steps as in Orca
  - evidence: test/herdr-app/agents.test.ts: evolution off, waiting proposal and candidate, invalid setting, unreadable setting and refused start. The texts are the ones of src/host/plugin-ui/texts that Orca uses.
- [x] The settings show the section "Evolution" with the same content as in Orca
  - evidence: Review: views/settings.js draws the group Evolution after Pipelines from evolutionSection, with the summary and level text of settings/page.ts. test/herdr-app/agents.test.ts checks both texts; no test draws the settings view itself.
- [x] The menu and each entry are reachable by mouse and by a key or the palette
  - evidence: test/herdr-app/agents.test.ts: click actions, Alt+A, arrow keys and Enter, a press outside, and a second click on the trigger, which closes the menu (fixed in cf9ecbd). Each entry has an id and a click handler in ui.js agentPopup.
- [x] The menu works in a pane 320 px wide, in German and English
  - evidence: Review: below 640 px shell.js puts the trigger beside the truncating location in a second row; the menu is 288 px wide, anchored to the trigger's right edge and scrolls vertically. test/herdr-app/agents.test.ts covers both languages. Checked on the code, not drawn at 320 px.
- [x] `herdr-app check` passes on the mod
  - evidence: herdr-app check passed on the mod installed from the code of cf9ecbd; npm run verify passed (1999 tests).
- [x] `docs/live-check/evolution-140-start-coach-herdr.md` holds the click steps for the user
  - evidence: Waived by the user: live-check files are no longer written (`.claude/rules/ui.md`, `.claude/rules/ui-herdr-app.md`).
