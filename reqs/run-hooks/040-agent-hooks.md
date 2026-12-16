---
type: story
blocked_by: [run-hooks/030-wait-and-runs-tab]
review: required
built: 7891d8b9b0a7a98da48340185667aa4c6cc0ca89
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
  - evidence: test/cli/run-start.test.ts verifies a separate terminal launch in the run checkout, including agent, model, effort, prompt and the full event. Native host tab check is documented.
- [x] A prompt that starts with a skill starts that skill in the syntax of the hook's agent
  - evidence: test/cli/run-start.test.ts verifies that /tools:publish reaches the codex session as $tools:publish and $publish reaches the other agent as /publish.
- [x] With `wait: true` the run goes on after the session reported its task as finished, or after the timeout; without it at once
  - evidence: test/cli/run-start.test.ts checks blocked dispatch until the agent reports, release at timeout while it is unfinished, immediate dispatch without wait, and ordering with a waiting command hook.
- [x] The outcome of the session is listed with the run like that of a command; a session that cannot start is failed with the reason, and the run goes on
  - evidence: test/cli/run-start.test.ts verifies outcomes, including the host launch refusal with its reason and a completed run. test/plugin-ui/runs-page.test.ts renders the agent action and reported failure.
- [x] `oxo check` warns about a skill of an agent hook in the project settings that the agent lacks or that is closed to model invocation, as it does for mapped skills
  - evidence: test/cli/check.test.ts verifies run-skill-missing and run-skill-not-invocable for two project hooks using the same skill with different agents.
- [x] The purpose `deliver` is gone from the settings, the coordinator's brief and the setup; a project that still maps it gets a finding from `oxo check` that names the agent hook on `run.ended` to write instead
  - evidence: The purpose list, coordinator brief and setup omit the retired purpose. test/cli/check.test.ts verifies the migration warning naming on: run.ended, agent and prompt.
- [x] `docs/domain-model.md`, `docs/components.md`, `docs/cli-json.md` and `skills/oxo-setup/skill-mapping.md` describe agent hooks and no longer `deliver`; the documentation says that an agent that changes files sets `wait: true`
  - evidence: The domain model, components, CLI JSON and setup skill describe agent hooks and require wait: true for agents that change files. oxo init refreshed both installed setup skill copies.
- [x] `npm run verify` passes
  - evidence: npm run verify exited 0 with 1,896 tests in 145 files. The existing lint warning in mods/oxolotl/main.js remains.
