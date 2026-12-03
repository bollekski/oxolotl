---
type: bug
disposition: ready-for-agent
skill: mattpocock-skills:tdd
review: required
built: 85d243d
verified: 49684830a22a18ee6fa4b18845c6ae0e0494cc64 claude
---
# Bind the coordinator after closing the run's setup terminal

## Observed

In plugin run `run_42ec13b2affc`, Orca rejected the first worker start with
`consumer_fenced`. Orca reported `coordinator_handle: null`. The build stayed
ready and the review stayed pending.

## Expected

Bind the launched coordinator to the run before it dispatches workers. If the
runner refuses the binding, close the coordinator and return the startup error.

## Reproduction

1. Start a build-and-review run through the plugin.
2. After the coordinator launches, inspect the run's coordinator binding.
3. The coordinator attempts to start the build worker and receives `consumer_fenced`.

## Context

Commits `5f64c67` and `7b08d36` close the setup terminal after creating the
task graph. The Orca adapter must bind the run to the launched coordinator's
terminal. The failure surfaced during live acceptance of
`release-1/050-publish/008-runs-call-plugin-cli`.

## Acceptance criteria

- [x] The runner binds the launched coordinator to the created run and waits for confirmation before reporting a successful start.
  - evidence: test/logic/runner-orca.test.ts checks run-use with the created run ID and coordinator handle, with ORCA_TERMINAL_HANDLE absent. test/cli/run-start.test.ts checks launch precedes binding.
- [x] A refused binding closes the coordinator and returns the runner's error.
  - evidence: test/logic/runner-orca.test.ts returns consumer_fenced from the fake and checks that the launched coordinator terminal is closed.
- [x] The regression tests fail before the fix and pass after it.
  - evidence: Both adapter tests failed before the fix: the run-use call was missing and a refused binding resolved successfully. Both passed after the fix.
- [x] `npm run verify` passes.
  - evidence: npm run verify passed: type check, Biome, and 1111 tests in 89 files.
