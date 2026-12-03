---
type: bug
skill: mattpocock-skills:tdd
---
# The status bar item stays empty for a run of several items

## Observed
A run of story 006 is running, but the status bar shows no oxolotl item ("leer/weg"). The plugin log has one line from the run's start and none after it:
`Status bar: not updated: tooltip: Too big: expected string to have <=256 characters`

## Expected
While a run's coordinator terminal is open, the status bar shows the run and its step, whatever the number and length of the run's item ids.

## Reproduction
1. Start a run of three items with long ids, such as `release-1/050-publish/006-spike-orca-runtime`, `release-1/050-publish/007-cli-from-sources` and `release-1/050-publish/008-runs-call-plugin-cli`.
2. Look at Orca's status bar: no oxolotl item.
3. `orca plugin logs local.oxolotl` shows the line under Observed.

## Out of scope
- The run index in `orca.storage` and the runner's answers are right: `orca terminal show` reports the coordinator as `connected: true`, `orca orchestration task-list` reports the verify task as `dispatched` with an `assignee`.
- Worktrees are not the cause. Several runs of one project at once are a later feature and not part of this bug.

## Context
- `src/host/plugin-worker/status-bar.ts`, `barItem`: `text` is fitted to `BAR_TEXT_MAX` (64), `tooltip` is not. It holds `<who> | <what>\n<name>: <ids>`; while no worker holds a task, `who` is all ids again, so three ids of about 45 characters give about 300 characters.
- Orca refuses a `tooltip` over 256 characters, measured in the plugin log above (Orca 1.4.273, 2026-11-25). `docs/orca-facts.md`, "Status bar", lists the limit for `text` only; add the tooltip limit there with its source.
- `update()` catches the refusal and retries every 5 s (`STATUS_EVERY_MS` in `main.ts`), so the item stays hidden for the whole run. `log` drops a message equal to the last one, so the log shows the failure once.
- Commit 6a6db5b (step of a worker in the item) shortens `who` to one id while a worker holds a task, which can bring the tooltip under the limit, but not while the coordinator works alone.

## Acceptance criteria
- [ ] The reproduction shows the status bar item for the run of three items, while the coordinator works alone and while a worker holds a task.
- [ ] A regression test under `test/plugin-worker/` that was red before the fix shows `barItem` keeps `tooltip` within 256 characters for a run of many long ids.
- [ ] `docs/orca-facts.md`, "Status bar", names the 256-character limit of `tooltip` with its source.
- [ ] `npm run verify` runs green.
