---
type: story
disposition: ready-for-agent
review: required
built: 48171120841d216001ad481ba5aa2dc4553f9fc6
verified: 6f6ba27c2ec023ca310b6cca3d461c53475c3d4c review
---
# A companion starts in a terminal beside the session it watches

## Goal
The user sees the watched session and its companion next to each other, whichever session they name.

## Context
- Spec and decisions: feature `companion-view`.
- Today `oxo companion` (`src/host/cli/main.ts`) takes the calling session from `ownSession()` and starts the agent with `launchAgent` of `src/logic/runner.contract`, which opens a separate terminal. `test/cli/companion.test.ts` covers it.
- Orca: `orca terminal split --terminal <h> --direction horizontal|vertical --command <text>` splits a terminal; `orca agent launch` has no option for it (`docs/orca-facts.md`, "Workspaces"; read, not measured).
- herdr app: `herdr-app --skill` documents `terminal.open` with `--place` and `--argv`, and `pane.split` with `--pane`. Only `pane.split` with a mod is measured (`docs/herdr-facts.md`).
- First step: start an agent with a prompt in a split of a throwaway Orca terminal. Check that the prompt arrives whole, that the new pane has a handle of its own, and which rights the agent gets. Do the same in the herdr app. Record the results in both facts files. Where the split fails, that host uses the tab of its own.
- Design: deliberately without design (command line and terminals only).
- Size: one operation of the runner contract, two adapters, one command and their tests, which fits a session.

## Acceptance criteria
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
