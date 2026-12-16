---
type: story
blocked_by: [evolution/130-start-coach-orca]
refs: [docs/evolution.md]
disposition: ready-for-agent
---
# Settings show evolution and start the coach, in the herdr app

## Goal
In the herdr app the user starts the coach the same way as in Orca.

## Context
- Decisions: `evolution/130-start-coach-orca`.
- Design: the section built by `evolution/130-start-coach-orca`, and `docs/designs/app-shell/workspace/` (`demo.html`, `demo.js`, `texts.js`, `ui.css`), scene `settings`, section "Evolution".
- The native settings are `src/host/herdr-app/mod/views/settings.js`. The mod sends the same facade requests as the HTML page (`.claude/rules/ui-herdr-app.md`).
- Size: one section of a native view over finished requests and texts, which fits a session.

## Acceptance criteria
- [ ] The settings show the section "Evolution" with the same summary, explanation and autonomy level as in Orca
- [ ] "Start coach" starts a coach session in the herdr app, reachable by mouse and by a key or the palette, and the section then offers "Show terminal"
- [ ] Evolution off, a waiting proposal, an invalid setting and a refused start show the same texts and next steps as in Orca
- [ ] The section works in a pane 320 px wide, in German and English
- [ ] `herdr-app check` passes on the mod
- [ ] `docs/live-check/evolution-140-start-coach-herdr.md` holds the click steps for the user
