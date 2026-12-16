# Run report of companion-view/010-start-beside-session

<!-- end-report:start -->
## End report

A companion starts in a terminal beside the session it watches

- Run: run_ecab658785c8
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] `docs/orca-facts.md` and `docs/herdr-facts.md` state, with version and date, whether an agent with a prompt starts in a split beside a given terminal, and with which rights
  - evidence: docs/orca-facts.md and docs/herdr-facts.md, Companion split (Orca 1.4.311, herdr-app 0.1.21, 2026-12-16): re-measured in review; a trusted claude took the whole prompt and replied, with the rights of its own user settings
- [x] `oxo companion` called in a session opens the companion in a terminal beside that session on each host whose measured split works
  - evidence: test/cli/companion.test.ts splits beside the calling terminal and starts in the project root (Orca) and beside pane p2 (herdr); real split measured on both hosts
- [x] `oxo companion` given another running session watches that session and opens beside it
  - evidence: test/cli/companion.test.ts for term_other and t2; real oxo companion --session on a throwaway Orca terminal answered beside: true and its prompt named that session
- [x] Without `--agent`, the companion runs on the same agent as the watched session
  - evidence: test/cli/companion.test.ts: codex inherited in Orca, claude from claude-code in herdr, --agent claude overrides
- [x] Where the host cannot split, the companion starts in a tab of its own, and both the text output and the `--json` output say that it does not stand beside the session
  - evidence: test/cli/companion.test.ts: separate tab in text for a session without a pane and for a closed window, beside: false in JSON when the host has no split command
- [x] A session that does not exist or has ended ends the command with exit code 1 and a message naming the session and the next step; no agent starts
  - evidence: test/cli/companion.test.ts for stale, closed, shell, finished and unknown sessions without a launch; real run against an ended and an unknown Orca session exited 1 with the message
- [x] `skills/oxo-operator/possibilities.md` names the wish to have a second agent watch a session, with the means, and `docs/cli-json.md` describes the changed output
  - evidence: skills/oxo-operator/possibilities.md first row; docs/cli-json.md, companion, with beside, folder and rights

### Worker points

- choice (build): Use --session <terminal> and return beside as a boolean. — The companion skill already accepts --session and callers need to know the actual placement.
- choice (build): Use the interactive agent with no added permission flags. — Both measured splits started the agent and preserved the folder trust prompt.
- choice (build): Fall back to a tab for unsupported splits or a missing pane, and propagate ambiguous errors. — A timed-out split may still start the companion and a retry could start two.
- choice (review): The companion always works in the root of the project the command runs in, also when it watches a session elsewhere — A split otherwise inherits the neighbor's folder, and the findings file would land there; the separate tab already worked this way
- choice (review): A closed herdr window leads to a separate tab instead of an error — The host cannot split then, and the criterion asks for a tab of its own; hc still starts the agent

### Changed tests

- test/cli/companion.test.ts: changed, 30 lines removed, 157 added

### Tasks

- task_9647fcae3fec companion-view/010-start-beside-session build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 71116 tokens | Output: 11532 tokens | Cache read: 3552416 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 889532 ms | User messages: 4
- task_338b43d00024 companion-view/010-start-beside-session review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 36 tokens | Output: 21083 tokens | Cache read: 1694081 tokens | Cache write: 141137 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 572853 ms | User messages: 0
<!-- end-report:end -->
