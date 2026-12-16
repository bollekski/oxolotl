# Run report of run-hooks/040-agent-hooks

<!-- end-report:start -->
## End report

An agent session reacts to an event and replaces the purpose deliver

- Run: run_11448698ea40
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] A hook with an agent, optional model and effort and a prompt starts a session of its own in the folder the event prescribes; the session gets the prompt and the event, and the user can open it on the host like any other session
  - evidence: src/host/composition/hook-agent.ts launches through runner.launchAgent in the event's checkout; test/cli/run-start.test.ts checks agent, model, effort, checkout, prompt and full event of a separate terminal launch. Opening the tab in the host was not tried; steps in docs/live-check/run-hooks-040-agent-hooks.md.
- [x] A prompt that starts with a skill starts that skill in the syntax of the hook's agent
  - evidence: test/cli/run-start.test.ts: /tools:publish reaches codex as $tools:publish, $publish reaches agy as /publish, both through the agent catalog.
- [x] With `wait: true` the run goes on after the session reported its task as finished, or after the timeout; without it at once
  - evidence: test/cli/run-start.test.ts: dispatch is refused until the report, goes on after a timeout of 1 second and at once without wait. The review fixed that one failed look at the session ended the wait; a new test covers it.
- [x] The outcome of the session is listed with the run like that of a command; a session that cannot start is failed with the reason, and the run goes on
  - evidence: test/cli/run-start.test.ts lists succeeded, failed with the agent's reason, and a refused launch with its reason beside the completed run; test/plugin-ui/runs-page.test.ts shows agent, prompt and failure in Runs.
- [x] `oxo check` warns about a skill of an agent hook in the project settings that the agent lacks or that is closed to model invocation, as it does for mapped skills
  - evidence: test/cli/check.test.ts: run-skill-missing and run-skill-not-invocable for project hooks, each checked for the hook's own agent.
- [x] The purpose `deliver` is gone from the settings, the coordinator's brief and the setup; a project that still maps it gets a finding from `oxo check` that names the agent hook on `run.ended` to write instead
  - evidence: skillPurposes, coordinator-brief.ts and skills/oxo-setup no longer hold deliver; test/cli/check.test.ts checks the warning retired-deliver-skill, which names an agent hook on run.ended.
- [x] `docs/domain-model.md`, `docs/components.md`, `docs/cli-json.md` and `skills/oxo-setup/skill-mapping.md` describe agent hooks and no longer `deliver`; the documentation says that an agent that changes files sets `wait: true`
  - evidence: All four files read: they describe agent hooks, hold no purpose deliver and say that an agent that changes files sets wait: true. The review also updated the runner section of docs/components.md.
- [x] `npm run verify` passes
  - evidence: npm run verify exited 0 on the reviewed code: 1897 tests in 145 files, one earlier lint warning in mods/oxolotl/main.js.

### Worker points

- choice (build): Use agent and prompt with optional model and effort on the hook entry. — This uses the same event, checkout and waiting fields as command hooks, with the same agent settings as a pipeline role.
- choice (build): Normalize a leading slash or dollar skill to the hook agent's invocation syntax. — The same leading skill name can be used in settings for different agents, and oxo check can resolve it for the declared agent.
- choice (build): Use run hook-result to report the session's outcome and keep the first result. — A separate session has no run task or command exit code. Explicit reporting releases the wait without treating intermediate turns as completion. A closed session without a report is shown as aborted.
- choice (build): Keep waiting agent actions in the same detached sequence as waiting commands. — The sequence and action deadline continue across separate wait-hooks calls, and a timed-out session can still finish.
- choice (build): Warn about the retired mapping and ignore it during settings reads. — An existing project remains readable while the check names the run.ended hook to configure.
- action (build): Check the agent hook in the native Runs view using docs/live-check/run-hooks-040-agent-hooks.md. — Confirm that the separate host session can be opened and its outcome appears in both languages and themes.
- choice (review): An agent hook counts as aborted only after about a minute of failed looks at its session — The first result stands, so one failed call to the host dropped the later report of the agent.
- choice (review): Left out the agent hooks that init wrote into .claude/settings.json and .codex/ while refreshing the skill copies — They hold paths of this computer and do not belong to the story.
- action (review): Go through docs/live-check/run-hooks-040-agent-hooks.md in the host — Tests prove the session start only against a stand-in for the host; opening the tab and the view in Runs were not looked at.

### Changed tests

- test/cli/check.test.ts: changed, 6 lines removed, 52 added
- test/cli/run-start.test.ts: changed, 0 lines removed, 130 added
- test/logic/run-start.test.ts: changed, 47 lines removed, 0 added
- test/plugin-ui/runs-page.test.ts: changed, 10 lines removed, 21 added
- test/skills/skill.test.ts: changed, 0 lines removed, 1 added

### Tasks

- task_2a407d4bbe80 run-hooks/040-agent-hooks build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.2-sol | Effort: medium | Input: 162537 tokens | Output: 33446 tokens | Cache read: 10242750 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 933815 ms | User messages: 0
- task_6f4e3ed57de5 run-hooks/040-agent-hooks review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 30 tokens | Output: 14055 tokens | Cache read: 1307350 tokens | Cache write: 137442 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 423663 ms | User messages: 0
<!-- end-report:end -->
