# Run report of worker-skills/050-map-daily-work

<!-- end-report:start -->
## End report

Setup maps the skills of the daily work

- Run: run_085172981942
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] Setup's mapping proposes `story`, `bug`, `fix`, `verify`, `review`, `coordinate`, `deliver` and `merge`, each with the steps or role that start it in this project's pipelines and their agents; a purpose no pipeline starts is shown as unused
  - evidence: skills/setup/skill-mapping.md step 1 lists one row each for story, bug, fix, verify, review, coordinate, deliver and merge, derives them from steps, fix.step and the coordinator as purposesStartedBy and start.ts do, names the agents and marks rows no pipeline starts as unused.
- [x] Setup offers the stage and shaping purposes only when the user asks, naming the bundled default
  - evidence: skills/setup/skill-mapping.md step 3 includes stage and shaping choices only on request and names the bundled `stage <n>` and `shape`.
- [x] After a confirmed mapping, `oxo check` reports no missing skill for the confirmed entries; setup tells the user to resolve an error it reports before ending
  - evidence: skills/setup/SKILL.md step 5 and the mapping-only rerun run `oxo check --json`, tell the user to resolve each error or missing or non-invocable skill and repeat until the confirmed entries pass; checkSettings in src/host/cli/main.ts reports run-skill-missing for every mapped run and coordinator purpose. `oxo check --json` on this project: no findings.
- [x] `README.md`, `docs/terminal.md` and `docs/domain-model.md` describe the mapping as the choice of the daily-work skills
  - evidence: README.md First run step 2, docs/terminal.md setup paragraph and docs/domain-model.md ProjectContext describe `skills` as the choice of daily-work skills.
- [x] `npm run verify` passes
  - evidence: npm run verify passed after the review commit: build, typecheck, biome lint, 1337 tests in 98 files.

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_3388cc187e90 worker-skills/050-map-daily-work claude-build (completed) | Step: claude-build | Role: build | Agent: codex | Model: gpt-6.2-astra | Effort: medium | Input: 41067 tokens | Output: 4725 tokens | Cache: 1442816 tokens | Cost: not available (agent did not report costs) | Duration: 260827 ms | User messages: 0
- task_d5cc38aff15b worker-skills/050-map-daily-work review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 28 tokens | Output: 7498 tokens | Cache: 625781 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 195798 ms | User messages: 0
<!-- end-report:end -->
