---
type: story
disposition: ready-for-agent
review: required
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
- [ ] `docs/orca-facts.md` and `docs/herdr-facts.md` state, with version and date, whether an agent with a prompt starts in a split beside a given terminal, and with which rights
- [ ] `oxo companion` called in a session opens the companion in a terminal beside that session on each host whose measured split works
- [ ] `oxo companion` given another running session watches that session and opens beside it
- [ ] Without `--agent`, the companion runs on the same agent as the watched session
- [ ] Where the host cannot split, the companion starts in a tab of its own, and both the text output and the `--json` output say that it does not stand beside the session
- [ ] A session that does not exist or has ended ends the command with exit code 1 and a message naming the session and the next step; no agent starts
- [ ] `skills/oxo-operator/possibilities.md` names the wish to have a second agent watch a session, with the means, and `docs/cli-json.md` describes the changed output
