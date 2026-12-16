# Run report of agent-settings/010-launch-values

<!-- end-report:start -->
## End report

Companion and coach start with the user's agent, model and effort

- Run: run_67bb786e42d4
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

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

### Worker points

- choice (build): Bei gewähltem Companion-Agenten gelten für leere Modell- und Aufwandsfelder dessen Einzelstartwerte. — Das entspricht der Auswahl beim Operator und Coach. Ohne Agent bleiben Modell und Aufwand ungesetzt.
- choice (review): Faults of the companion and coach settings use the existing localized setting texts instead of fixed English messages. — The window speaks the user's language, and the operator already words its faults this way. The text for an unknown agent now names the affected setting, for the operator too.
- action (review): Run `npm run deploy` in a terminal of the herdr app. — The deploy from this session updated Orca only; the herdr app still shows the earlier pane until then.

### Changed tests

- test/logic/evolution.test.ts: changed, 0 lines removed, 12 added
- test/logic/runner-herdr.test.ts: changed, 0 lines removed, 40 added
- test/logic/runner-orca.test.ts: changed, 0 lines removed, 37 added
- test/plugin-worker/companion.test.ts: changed, 6 lines removed, 57 added
- test/plugin-worker/project-settings.test.ts: changed, 0 lines removed, 59 added

### Tasks

- task_f114fa4b260b agent-settings/010-launch-values build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 79070 tokens | Output: 10854 tokens | Cache read: 2989478 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 620371 ms | User messages: 1
- task_1ccd3e31734b agent-settings/010-launch-values review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 36 tokens | Output: 18725 tokens | Cache read: 1676498 tokens | Cache write: 160560 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 360747 ms | User messages: 0
<!-- end-report:end -->
