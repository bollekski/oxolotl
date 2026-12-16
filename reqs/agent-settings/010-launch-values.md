---
type: story
blocked_by: [evolution/130-start-coach-orca]
disposition: ready-for-agent
review: required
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
- [ ] The user settings accept agent, model and effort for the companion and for the coach, and Orca's plugin settings list them
- [ ] A companion started from the window runs on the set agent, model and effort, in Orca and in the herdr app, beside the session and in a tab of its own
- [ ] Without a companion agent, the companion runs on the watched session's agent, and a set companion model or effort is not passed
- [ ] A coach started from the window runs on the set values; an empty one falls back like the operator's
- [ ] An unknown agent or a value that is no text stops the start and names the setting and the next step
- [ ] `oxo companion` and `oxo evolve` start as before
