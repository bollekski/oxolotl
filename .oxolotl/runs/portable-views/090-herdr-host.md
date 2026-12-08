# Verification of portable-views/090-herdr-host

`review-codex` reviewed `871eeb5..661560f`, excluding the story added by `eb93c96`.
The application, tests, and live-check instructions in the checkout match `661560f`.
`npm run verify` passed all 1,582 tests. The targeted Herdr and neutrality run passed 71 tests.
`herdr-app check` 0.1.20 passed on a fresh copy of the mod with its own HC session name,
XDG directories, and virtual display. For the desktop palette and pane interactions,
this review used the recorded desktop evidence and the pane and CLI tests.

## Previous findings

1. **Repository moved during the Git read.** Both Git calls now handle a vanished directory.
   The branch read checks the Git root that it passed to Git, and failures with the directory
   still present are reported. The facade test moves a second workspace's repository before
   `git branch --show-current` and verifies that `work.live` still serves the project.
2. **Core status `error`.** `src/logic/runner.herdr/status.ts` maps it to `blocked` for the
   runner, agent listing, events, and reconnect snapshots. The listing and reconnect tests
   cover an agent becoming blocked alongside another agent.
3. **Malformed status record.** A string in the `hc get` status record throws with the
   terminal-specific command and the next step. A malformed reconnect snapshot reports
   `hc events` and the same next step without emitting a false `done`. Both paths are covered
   by `test/herdr-app/host.test.ts`.

## Findings

1. **Criterion 4 still specifies the Host location.**
   `f7bac82` moves Herdr-specific observation into
   `src/logic/runner.herdr/session-observation.ts`. The architecture test allows product names
   in implementation folders, consistent with AGENTS.md. The story explicitly limits
   `herdr` to the Host adapter, the mod and `docs/herdr-facts.md`. The observation's new
   location fails that part of the criterion. Resolve the criterion's wording or the location.
2. **The observation move changes what terminal reads report when hc refuses.**
   `src/logic/runner.herdr/hc.ts:84` drops the arguments from structured refusal messages.
   With the same `not_found` response, `terminal.peek` used to expose
   `hc read t99 --json --lines 5 failed with not_found: no terminal` and now exposes
   `hc read failed with not_found: no terminal`. A CLI stub also confirmed that a string
   `error` field, which the previous decoder accepted as a refusal, now throws
   `RunnerError` with “answered no JSON”. The facade handles
   `SessionObservationError` as a pane error and lets `RunnerError` escape. Preserve the
   observation's refusal handling and diagnostic context across the move.

## Outside this review

- Agent listing already ignored non-string `hc ls` status values before the reviewed change.
  A malformed list value can thus suppress an agent before `hc get` runs. The prior finding
  concerned the status record in `hc get` and reconnect snapshots.
- `oxo check` already warns that `exchangeable-runner/010-spike-facts` has 11 criteria.
