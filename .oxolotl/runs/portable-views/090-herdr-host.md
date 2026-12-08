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

## Delta review of 5566c40

`review-codex` reviewed `01a176c..5566c40` and criterion 4 as revised by the
user's decision in `837a281`. The delta leaves the evidence for criteria 1, 2, 3 and 5
and the three previous findings above intact. The refusal checks used local stubs.
`npm run verify` passed all 1,584 tests, including the two new facade cases and
`test/architecture/neutrality.test.ts`. No live core was used.

1. **Brand placement.** The revised criterion allows the session observation in
   `src/logic/runner.herdr/`. On the reviewed tree, the source references are within
   Host and that implementation folder. The adapter documentation carries its product
   name, and the domain model and contracts are product-neutral.
2. **Terminal read refusals.** The new facade tests cover both structured and string
   refusals with the arguments to `hc read`. Local stubs also confirmed that both
   refusal formats preserve the exit code and end the command prefix before `--` on
   `hc run`.

## Findings

## Outside this review

- A failed agent launch without JSON can disclose its prompt. The fallback in
  `src/logic/runner.herdr/hc.ts:103`–`105` includes the original `execFile` error,
  which Node builds from the full command line. A local call with `/bin/false`
  and a synthetic prompt confirmed the disclosure in `runner_answer_unreadable`.
  The same fallback already includes the original error in `01a176c`.
- Agent listing already ignored non-string `hc ls` status values before the reviewed change.
  A malformed list value can thus suppress an agent before `hc get` runs. The prior finding
  concerned the status record in `hc get` and reconnect snapshots. Tracked as
  `portable-views/herdr-ls-status-fails-loud`.
- `oxo check` already warns that `exchangeable-runner/010-spike-facts` has 11 criteria.
