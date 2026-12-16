---
type: feature
first_delivered: true
---
# The user attaches anything to the events of a run

## Goal
A run reports its transitions as events, and the user attaches any action to them: a command that
`oxo` runs, or an agent session. What an action does is the user's own responsibility. Examples are
a deploy after every completed feature, a pull request at the end of a run, a push notification, a
sound or shutting the computer down; oxolotl knows none of them. It works the same on every host
and runner.

## Decisions (user, 2026-12-13)
- A hook only reacts. It never changes the outcome of a run: a failed hook shows as failed with the
  run, and the run goes on. Whatever must be able to stop a run is a step.
- It is an interface; the concrete deploys, pull requests and notifiers are the
  user's own actions behind it.

## Decisions (user, 2026-12-16)
- **Two kinds of action.** `command`: `oxo` runs it and gives it the event as JSON on stdin.
  `agent`: an agent session with an agent setup (agent, model, effort), a prompt, which may call a
  skill, and the event.
- **Events.** An event exists where `oxo` carries out the transition itself:

  | Event | When |
  | --- | --- |
  | `run.started` | the run is created and its coordinator started |
  | `step.started`, `step.ended` | a worker starts or ends a step, the user's own steps included; ended `completed` or `failed` |
  | `item.ended` | an item is done, stopped or deferred |
  | `feature.completed` | the run delivers the last open item of a feature |
  | `user.needed` | the run waits for the user |
  | `run.ended` | the run ends in order: `completed`, `stopped` or `deferred` |
  | `run.merged` | the branch is merged through `oxo`, by the user or automatically |

- **A crash is no event.** When the coordinator dies, nobody calls `oxo`. Noticing it would need a
  process that lives as long as the run, which ADR-0013 rejected as coordinator.
- **`user.needed` is one of the most important events.** The coordinator reports through `oxo` that
  it waits for the user. Its brief asks for that call only when a hook listens to `user.needed`, so
  a run without such a hook costs the same as before.
- **An event without a hook triggers nothing.**
- **`oxo` fixes the hooks when the run starts**, for every event. A hook added or changed during a
  run counts from the next run. Two reasons: the coordinator's brief is written at the start, and a
  worker that changes the settings in its worktree cannot bring a hook into the running run.
- **Hooks live in two places**, and a run uses those of both: the project settings
  (`.oxolotl/oxolotl.json`), committed and valid for the whole team, such as a deploy; and the
  user's own settings outside the repository, valid for all their projects, such as a sound.
  Pipeline files hold no hooks, because each would need its own copy. A switch to turn a hook off
  for one run is left out until a case needs it.
- **The user decides per hook whether the run waits:** `wait: true`; without it `oxo` starts the
  action and goes on. A waiting hook holds the run until the command ended or the agent session
  reported its task as finished. `wait` sets only the moment, never the outcome: the run goes on
  after a failed action too.
- **A waiting hook has a `timeout`** the user sets, also above the ten minutes an agent's shell call
  may take; the coordinator then waits in several calls.
- **An action works in the checkout of the run**, which holds its branch and reports. On `run.merged`
  it works in the checkout the run started from, which holds the merged result. An agent session is
  a session of its own that the user can open like any other. An agent without `wait: true` shares the
  folder with the next worker; the documentation says that an action that changes files sets
  `wait: true`.
- **An `agent` hook on `run.ended` replaces the purpose `deliver`**, which goes: one concept for one
  job. `oxo check` reports a project that still maps `deliver` and names the hook that replaces it.
  The purpose `merge` stays, because it changes the outcome of the run.
- **The rights of an action are the user's business.** When a sandbox of the coordinator's agent stops
  an action, the user allows it there; that is a step of that agent's users. oxolotl shows the
  failure. An action whose process is gone without a result shows as aborted with an unknown result,
  with a sandbox named as possible cause (agent's addition).
- The outcomes show in the tab Runs, deliberately without a design.

## Proposals
- The event carries run, item or feature, step, branch, base, merge gate, commit, outcome and a
  pointer to the report, so that an action on `run.ended` can tell whether there is something to
  hand over: `deliver` ran only with a worktree under `merge: human`, the event comes at every end.
- The coordinator's side emits `step.ended`, not the worker's report, so that no hook depends on the
  rights of a worker.
- Without `timeout` a waiting hook waits at most ten minutes. When the time is up, the run goes on,
  the action keeps running, and the run shows that the wait was exceeded.
- Several waiting hooks on one event run one after the other in the order of the file, those of the
  project before those of the user.
- The outcome of each action (running, succeeded, failed with exit code and output) is kept with
  the run and shown in the tab Runs and through `oxo`, also after the run ended. The committed end
  report does not carry it: it is written per item, before an action on `run.ended` starts.

## Context
- `run advance`, `run finish` and `run defer` each end one item. `oxo` has no state for the end of a
  run and derives it: the run ends with its last item, or when the user stops or defers one
  (`src/logic/pipeline/coordinator-brief.ts`).
- Today the coordinator asks the user only in its terminal (`userQuestion` in
  `src/logic/pipeline/brief-texts.ts`). `run ask` carries a worker's question to the coordinator,
  not to the user.
- A merge with plain `git` or through a mapped merge skill triggers no `run.merged` while `oxo` does
  not learn of it.
- The coordinator starts the mapped `deliver` skill after the last item of a run in its own worktree
  under `merge: human`, and `merge` from the last successful advance
  (`src/data/project-settings.contract/index.ts`, feature `worker-skills`).
- A project hook runs commands on every computer that clones the project and starts a run, with the
  same trust as the project's `verify` commands.
- `feature-review` uses the same moment as `feature.completed`.

- Measured on 2026-12-16 with codex-cli 0.177.4 on Linux: a detached child process of a command under
  `codex sandbox` (`workspace-write`) ended with that command; the same child started outside the
  sandbox went on. Whether the `oxo` calls of a real codex coordinator run inside the sandbox is not
  measured; calls to the Orca runner rerun outside it (`docs/orca-facts.md`).

- Out of scope: noticing a crashed run, a switch per run, filters on an event's outcome (the action
  reads it from the event).

## Acceptance (proposal)
A run with one hook on each event triggers each at its transition. A failing hook shows as failed with
the run, and the run ends as it would without it. A run without hooks has the brief and the course
of today, apart from the purpose `deliver`.

## Stories
1. `run-hooks/010-command-hooks`: Commands react to the start of a run, the end of an item and the end of the run
2. `run-hooks/020-all-events`: Hooks on every other event, `user.needed` among them
3. `run-hooks/030-wait-and-runs-tab`: A run waits for an action, and the tab Runs shows every outcome
4. `run-hooks/040-agent-hooks`: An agent session reacts to an event and replaces `deliver`
