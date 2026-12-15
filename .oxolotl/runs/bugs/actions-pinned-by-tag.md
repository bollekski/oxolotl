# Run report of bugs/actions-pinned-by-tag

<!-- end-report:start -->
## End report

# The GitHub workflows run actions by tag instead of by commit

- Run: run_8e5377becce5
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] Every `uses:` under `.github/workflows/` names a full commit SHA with its version as a comment
  - evidence: All six uses in .github/workflows/verify.yml and publish-npm.yml name a full commit SHA with its version as a comment; git ls-remote returns the same SHAs for actions/checkout v7.0.1 and actions/setup-node v7.2.0.
- [x] The workflow `verify` passes on GitHub with the pinned actions
  - evidence: https://github.com/bollekski/oxolotl/actions/runs/49542631537: Verify passed on 2026-12-15 (jobs verify and windows) for a branch from origin/main with the two workflow files of a1a05bb.

### Changed tests

(none)

### Tasks

- task_cad78a56e5af bugs/actions-pinned-by-tag build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 22572 tokens | Output: 1739 tokens | Cache: 440219 tokens | Cost: not available (agent did not report costs) | Duration: 183181 ms | User messages: 0
- task_96f402c633c7 bugs/actions-pinned-by-tag review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 24 tokens | Output: 7482 tokens | Cache: 564697 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 1607895 ms | User messages: 2
<!-- end-report:end -->
