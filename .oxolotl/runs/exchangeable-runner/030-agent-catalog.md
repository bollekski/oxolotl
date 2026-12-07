# Run report of exchangeable-runner/030-agent-catalog

<!-- end-report:start -->
## End report

Agent knowledge lives in an agent catalog, not in the Orca runner

- Run: run_68be84175780
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] No file under `src/logic/runner.orca/` names an agent's skill folder, model, skill syntax or session file layout; the catalog component holds them
  - evidence: The Orca runner keeps its supported agents and default; model IDs, skill paths, syntax and session layouts are defined in agent-catalog.builtin. The runner matches Orca dispatch prompts via agent-catalog.contract.
- [x] `oxo init`, the pipeline editor's agent offers and the usage of a finished Orca run show the same as before; the existing tests of these paths pass unchanged in their assertions
  - evidence: npm run verify passed with 1,355 tests across 99 files. Assertions for oxo init, plugin-worker start and runs, and finished-run usage in runner-orca.test.ts are unchanged from 1a9c403; the skill assertions moved to agent-catalog.test.ts.
- [x] The Runner contract no longer carries `agentSkills`, `agentChoices` or `skillInvocation`; callers take them from the catalog
  - evidence: Runner has none of the three members. CLI init and project skills, plugin-worker offers and operator launch, and pipeline brief and merge rendering use AgentCatalog wired in the two composition roots.

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_63e339b211e9 exchangeable-runner/030-agent-catalog claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 96 tokens | Output: 55567 tokens | Cache: 6658240 tokens | Cost: 3.8982172 USD | Duration: 761868 ms | User messages: 0
- task_dc1c07444aca exchangeable-runner/030-agent-catalog review-codex (completed) | Step: review-codex | Role: verify | Agent: codex | Model: gpt-6.2-sol | Effort: medium | Input: 74331 tokens | Output: 4635 tokens | Cache: 2216576 tokens | Cost: not available (agent did not report costs) | Duration: 258388 ms | User messages: 0
<!-- end-report:end -->
