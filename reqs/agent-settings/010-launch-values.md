---
type: story
blocked_by: [evolution/130-start-coach-orca]
disposition: ready-for-agent
review: required
built: 9730b59fe320e151b792eba1540467d51181f61a
verified: ab7594c772ec7e9e893b01d397947462ff0bf829 review
---
# Companion and coach start with the user's agent, model and effort

## Goal
A companion or coach started from the window runs on the agent, model and effort the user set.

## Context
- Decisions: feature `agent-settings`.
- `operatorPick` in `src/host/ui-facade/agent-settings.ts` is the pattern; the operator's settings are declared in `orca-plugin.json`.
- `CompanionLaunch` (`src/logic/runner.contract/index.ts`) carries no model and no effort, and both runners set them to null. The Orca runner builds the split's command line itself (`src/logic/runner.orca/index.ts`), so it has to add each agent's flags.
- `launchCoach` in `src/logic/evolution/index.ts` passes null for all three.
- Design: deliberately without design (settings and launches only).
- Size: one contract, two runners, two launches and their tests, which fits a session.

## Acceptance criteria
- [x] The user settings accept agent, model and effort for the companion and for the coach, and Orca's plugin settings list them
  - evidence: orca-plugin.json declares the six string settings with empty defaults; agent-settings.ts reads the same keys through user-settings.orca and user-settings.json.
- [x] A companion started from the window runs on the set agent, model and effort, in Orca and in the herdr app, beside the session and in a tab of its own
  - evidence: test/plugin-worker/companion.test.ts passes agent, model and effort to the runner; test/logic/runner-orca.test.ts and test/logic/runner-herdr.test.ts check the flags beside the session and in a tab of its own. Not started live.
- [x] Without a companion agent, the companion runs on the watched session's agent, and a set companion model or effort is not passed
  - evidence: test/plugin-worker/companion.test.ts: a blank companionAgent with model and effort set launches with agent, model and effort null; test/cli/companion.test.ts covers the watched agent on both runners.
- [x] A coach started from the window runs on the set values; an empty one falls back like the operator's
  - evidence: test/plugin-worker/project-settings.test.ts checks the set values and the single-session fallbacks; coachPick and operatorPick share agentPick. test/logic/evolution.test.ts checks that the runner receives them.
- [x] An unknown agent or a value that is no text stops the start and names the setting and the next step
  - evidence: test/plugin-worker/companion.test.ts and project-settings.test.ts check the fault with its setting and that nothing starts; test/plugin-ui/companion-page.test.ts, test/herdr-app/companion-view.test.ts and test/herdr-app/agents.test.ts check the text with the setting and where to correct it.
- [x] `oxo companion` and `oxo evolve` start as before
  - evidence: src/host/cli/main.ts passes null for model and effort and starts the coach without a pick; test/cli/companion.test.ts, test/cli/evolve.test.ts and test/logic/evolution.test.ts pass.
