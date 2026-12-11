# Run report of exchangeable-runner/110-agents-commit-in-sandbox

<!-- end-report:start -->
## End report

Agents of a run commit in their worktree without an approval review

- Run: run_d1103dc52fea
- Ended by: Stopped by the user at a decision point
- Fix rounds: 0 of 0

### Criteria

- [ ] The facts above stand with version and date in the facts file of the adapter that binds codex, and the unmeasured points are measured or still marked
- [ ] A codex worker that a run starts in a linked worktree commits on its branch, and its session log shows no escalation for `git add` or `git commit`
- [ ] A codex agent in the project's main checkout commits, and its session log shows no escalation for `git add` or `git commit`
- [ ] Such an agent still fails to write a file in a sibling repository or in another worktree of the same repository
- [ ] `oxo set`, `oxo criterion` and `oxo built` run inside codex's sandbox without escalation
- [ ] Only the runner adapter and the agent catalog name codex, its flags or its config keys; the runner contract names the capability (a writable git dir for the agent's checkout)
- [ ] `oxo check` and `npm run verify` pass

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_71b69b451dbf exchangeable-runner/110-agents-commit-in-sandbox build (open) | Step: build | Role: build | Agent: codex | Model: gpt-6.2-sol | Effort: medium | Input: 100425 tokens | Output: 16596 tokens | Cache: 3554688 tokens | Cost: not available (agent did not report costs) | Duration: not available (runner did not report dispatch start and completion times) | User messages: 0
- task_d012227b2f0d exchangeable-runner/110-agents-commit-in-sandbox review (open)
<!-- end-report:end -->
