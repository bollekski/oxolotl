# Run report of board/020-run-settings

<!-- end-report:start -->
## End report

Setting for working in a worktree

- Run: run_7b2c4d197eeb
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] Settings shows the value for the project, with worktree on while the user set nothing, in Orca and in the herdr app
  - evidence: test/plugin-worker/project-settings.test.ts: worktree true while nothing is stored, false after saving. test/plugin-ui/editor-head.test.ts: the Runs section of Settings shows the value, saves the switch and takes it back when saving fails. test/herdr-app/settings-view.test.ts: summary of the herdr section; views/settings.js draws the same switch, herdr-app check passed on a fresh copy of the mod.
- [x] The value holds for this user and project only, and no file of the repository changes
  - evidence: test/host-contracts/user-folders.test.ts: the value survives a restart, stays apart per user and project, holds for every worktree of the project, and git status stays empty after saving.
- [x] Composing a run opens with the worktree choice of the settings and can change it for one run
  - evidence: test/plugin-ui/compose-model.test.ts: prefill takes the setting, followSetting keeps a choice made for this run. test/plugin-ui/runs-page.test.ts: an unfinished run opens with a setting changed since. test/plugin-worker/runs.test.ts: runs.offer carries the setting. Both hosts pass it to prefill.
- [x] `oxo run start` without a worktree flag follows the setting, and a flag for each choice overrides it for one run
  - evidence: test/cli/run-start.test.ts: with the setting off it starts on main without a flag and on run/010-ready with --worktree; --no-worktree works in the checkout with the setting unset; both flags at once exit 2.
- [x] An unreadable or invalid stored value is reported with its place and the next step; no default replaces it silently
  - evidence: test/host-contracts/user-folders.test.ts: malformed JSON, null, a text value and an unreadable runs.json are refused with the file and the repair; a failed save names file and next step (user-settings.json/index.ts, saveWorktree).
- [x] `npm run verify` passes
  - evidence: npm run verify on 94fa273: typecheck and lint pass, 2056 tests in 151 files pass.

### Worker points

- choice (build): Store the preference in runs.json in the user configuration folder, keyed by checkout path. — Both hosts and the CLI share the value without touching project files.
- choice (build): Apply the setting to fresh compositions and preserve unfinished drafts. — An explicit choice for a run survives navigation and refresh.
- choice (build): Use --worktree and --no-worktree as mutually exclusive overrides. — The existing checkout flag keeps its meaning and either choice can be made for one run.
- action (build): Check Settings and Compose in Orca and the herdr app after updating the pane with npm run deploy in a herdr terminal. — The UI requires manual acceptance. Deployment here refreshed Orca only.
- choice (review): The worktree setting holds for the project with all its worktrees, keyed by its shared git folder — The build stored it per checkout, so a worktree of the same project fell back to the default
- choice (review): runs.json ignores XDG_CONFIG_HOME — Orca starts its plugin worker without that variable, so Settings and the command line would have used two different files
- choice (review): An unfinished run in Compose run follows a changed setting unless the user switched the worktree for that run — It is kept as soon as the page opens, so a setting changed later never reached it
- action (review): Decide whether the dialog Start for a single item should follow the worktree setting too — It still opens with the last choice made there, or with a worktree; the story names only composing and oxo run start, so I left it
- action (review): Try Settings > Runs and Compose run once in Orca and in the herdr app — Only mechanical checks ran; nobody has seen the section drawn
- action (review): Run npm run deploy in a terminal of the herdr app — The deploy ran outside that app, so its installed pane still lacks the new section

### Changed tests

- test/cli/help.test.ts: changed, 1 lines removed, 1 added
- test/cli/run-start.test.ts: changed, 0 lines removed, 21 added
- test/herdr-app/host.test.ts: changed, 0 lines removed, 4 added
- test/herdr-app/runs-view.test.ts: changed, 1 lines removed, 1 added
- test/herdr-app/settings-view.test.ts: changed, 1 lines removed, 9 added
- test/host-contracts/user-folders.test.ts: changed, 1 lines removed, 42 added
- test/plugin-ui/compose-model.test.ts: changed, 11 lines removed, 14 added
- test/plugin-ui/editor-head.test.ts: changed, 1 lines removed, 6 added
- test/plugin-ui/runs-page.test.ts: changed, 0 lines removed, 1 added
- test/plugin-worker/operator.test.ts: changed, 0 lines removed, 2 added
- test/plugin-worker/project-settings.test.ts: changed, 1 lines removed, 24 added
- test/plugin-worker/run.test.ts: changed, 0 lines removed, 1 added
- test/plugin-worker/runs.test.ts: changed, 0 lines removed, 2 added
- test/ui-facade/compose.test.ts: changed, 0 lines removed, 4 added

### Tasks

- task_9bdac7f9e221 board/020-run-settings build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 96103 tokens | Output: 13084 tokens | Cache read: 4185872 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 687197 ms | User messages: 0
- task_76bcc23ac3f9 board/020-run-settings review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 42 tokens | Output: 24908 tokens | Cache read: 2722742 tokens | Cache write: 178930 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 620655 ms | User messages: 0
<!-- end-report:end -->
