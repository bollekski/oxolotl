---
type: story
blocked_by: [evolution/130-start-coach-orca]
refs: [docs/evolution.md]
disposition: ready-for-agent
review: required
built: 7414b0835f4a3f3e6e288a5d393372363059e7f5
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
  - evidence: shell.js paneHead uses AgentsMenu on both layouts for all pages. test/herdr-app/agents.test.ts checks all three descriptions in English and German.
- [x] "Operator" starts the operator, "Companion" opens the companion page, "Coach" starts a coach session in the herdr app; each shows its start until it is done or failed
  - evidence: test/herdr-app/agents.test.ts exercises operator.launch, Companion navigation and coach.launch, pending and completed feedback and double-start prevention. views/companion.js shows session loading.
- [x] Evolution off, a waiting proposal or candidate, an invalid setting and a refused start show the same texts and next steps as in Orca
  - evidence: test/herdr-app/agents.test.ts covers setup when off, pending proposal and candidate, invalid settings, stale reads and refused launches using the shared texts.
- [x] The settings show the section "Evolution" with the same content as in Orca
  - evidence: views/settings.js adds Evolution after Pipelines. test/herdr-app/agents.test.ts checks summary and level text in both languages.
- [x] The menu and each entry are reachable by mouse and by a key or the palette
  - evidence: test/herdr-app/agents.test.ts exercises the installed menu via click actions, Alt+A, arrow keys and Enter. ui.js gives each entry an id and click handler.
- [x] The menu works in a pane 320 px wide, in German and English
  - evidence: shell.js puts the trigger beside the shrinking breadcrumb in a second row at 320 px. ui.js anchors a 288 px vertical popup on the right. test/herdr-app/agents.test.ts checks both languages.
- [x] `herdr-app check` passes on the mod
  - evidence: herdr-app check passed on the installed mod at /tmp/oxo140-mWLmIt/mods/oxolotl. npm run verify passed all 1999 tests.
- [ ] `docs/live-check/evolution-140-start-coach-herdr.md` holds the click steps for the user
