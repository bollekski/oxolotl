# Real runs in Orca

Two manual runs check the story run end to end in Orca: one story reaches `verified`, one with an
unattainable criterion ends at the limit with an end report. They start real agents, so they are
not part of `npm run verify`. Last run on Orca 1.4.272, 2026-11-24.

## Setup

1. Build oxolotl (`npm run build`) and put `oxo` on `PATH` for Orca's terminals, for
   example a script `~/.local/bin/oxo` that runs `node <repo>/dist/host/cli/main.js "$@"`.
   Coordinator and workers call it.
2. Create a throwaway git repository outside this repo, with a local `user.name` and
   `user.email`, and commit these files on `main`:
   - `.oxolotl/oxolotl.json`: `language`, `verify` with `"greeting": "test -f greeting.txt"`, one principle.
   - `reqs/010-greeting.md`: a story with one criterion, "The file `greeting.txt` in the project
     root holds exactly the line `hello`".
   - `reqs/020-impossible.md`: a story with one criterion, "The file `greeting.txt` in the
     project root holds one integer that is both even and odd".
   - `.oxolotl/pipelines/haiku.json`: the built-in steps and two fix rounds, every role with
     `model` set to a small model, so a run costs little.
3. `oxo next` lists both stories.

## Runs

In an Orca terminal in the throwaway repository:

```sh
oxo run start 010-greeting --pipeline haiku --json
oxo run start 020-impossible --pipeline haiku --json
```

Follow each coordinator in the tab named by `coordinator.handle`, and the tasks with
`orca orchestration task-list --run <runId> --json`.

- 010-greeting: build and verify complete; on `run/010-greeting` the story carries
  `review: required`, `built` and `verified: <sha> verifier`, its criterion ticked with an
  `evidence` line. `oxo run merge <runId>` in the throwaway repository merges the branch
  into `main`.
- 020-impossible: build, verify, `fix-1`, `verify-1`, `fix-2`, `verify-2` complete. The
  coordinator asks in its tab whether to stop or defer; answer "defer" there. It runs
  `oxo run defer`, which commits `.oxolotl/runs/020-impossible.md` on
  `run/020-impossible` with the verifier's findings, the open criterion, its `unmet` line, the
  rounds and the task ids.

## Cleanup

Close the coordinator tabs (`orca terminal close --terminal <handle> --json`) and remove the run
worktrees (`orca worktree rm --worktree path:<path> --force --delete-branch --json`). Orca keeps a
run branch with commits; delete it with `git branch -D`.

## Pitfalls seen

- Agents whose own tools know the earlier rqm format wrote `status:` into story files; `oxo check`
  reports it. It does not change the run's decision.
- The coordinator asks the user as text in its tab, not through a question prompt. Watch that tab.
