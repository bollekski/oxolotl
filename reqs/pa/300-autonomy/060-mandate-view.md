---
type: story
blocked_by: [pa/300-autonomy/050-decision-report]
disposition: ready-for-human
---
# Mandates and delegated decisions in a host view

## Goal
The user confirms, rejects and revokes mandates and reads delegated decisions in a view of the
project, without a terminal.

## Context
The feature `pa/300-autonomy` holds the decisions of the interview and the section "Mandates"
in `pa` the mandate rules. Read both before building. The security rules of
`pa/100-communication` hold here too. Acceptance uses a test MCP client in the PA's place and
the garden app example.

- The `oxo mandate` command of `010-mandate-proposal` and `050-decision-report` holds the
  behaviour; this view is a second surface on it.
- Design: missing. Draw the drafts of the view with the user under
  `docs/designs/pa/300-autonomy/060-mandate-view/` (`.claude/rules/ui-drafts.md`), then cut the
  criteria. Until then this story waits for the user.

## Why it fits a session
To be judged once the draft exists.

## Acceptance criteria
- [ ] The draft of the view lies under `docs/designs/pa/300-autonomy/060-mandate-view/` and the user approved it
