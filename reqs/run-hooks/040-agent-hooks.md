---
type: story
blocked_by: [run-hooks/030-wait-and-runs-tab]
review: required
built: 7891d8b9b0a7a98da48340185667aa4c6cc0ca89
verified: 252edb47c26853935af321ed19449f378f4c6d25 review
---
# An agent session reacts to an event and replaces the purpose deliver

## Goal
The user attaches an agent with a prompt, which may call a skill, to an event, such as one that opens a
pull request at the end of a run. The special purpose `deliver` goes.

## Context
The feature `run-hooks` holds the decisions.

- Single agent sessions exist: `Sessions.start` in `src/logic/pipeline.contract/index.ts` starts one in an
  existing folder with agent, model, effort and prompt, on every runner.
- A waiting agent hook ends when the session reports its task as finished; how it reports is the
  builder's choice (proposal: the prompt names an `oxo` command, as a worker's brief does).
- `deliver` is a coordinator purpose (`src/data/project-settings.contract/index.ts`,
  `src/logic/pipeline/start.ts`, `coordinator-brief.ts`, `brief-texts.ts`), described in
  `docs/domain-model.md` and `skills/oxo-setup/skill-mapping.md`. It ran only with a worktree under
  `merge: human`. `merge` and `coordinate` stay.
- After changing `skills/`, refresh the copies as `AGENTS.md` says.
- Fits one session: one more kind of action on the existing session start, and the removal of one
  purpose.

## Acceptance criteria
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
