---
type: story
blocked_by: [pa/300-autonomy/020-delegated-answers]
---
# Delegated decisions are reported and can be objected to

## Goal
The user sees every decision the PA took in their place, without being interrupted, and an
objection becomes a correction instead of an undo.

## Context
The feature `pa/300-autonomy` holds the decisions of the interview and the section "Mandates"
in `pa` the mandate rules. Read both before building. The security rules of
`pa/100-communication` hold here too. Acceptance uses a test MCP client in the PA's place and
the garden app example.

- Builds on `020-delegated-answers` (record of delegated answers).
- An answer against the recommendation is already a correction the coach reads
  (`release-2/120-run-questions`); an objection joins those corrections.
- The PA's grouping and timing are its own behaviour; oxolotl shapes them through the
  connection's instructions and tool descriptions.

## Why it fits a session
One list command, one PA read tool, one objection with its record, and the connection
instructions, with tests: about 4–6 files.

## Acceptance criteria
- [ ] `oxo mandate decisions` in the project lists every delegated decision with question, answer, reason, PA name, mandate and time
- [ ] The PA reads the delegated decisions since a given time and reports them on request; the connection instructions tell it to report them grouped at a suitable moment and not to interrupt for them
- [ ] The user objects to a decision in the project or through the PA; the objection is recorded as a correction with its text, the continued work stays as it is (test)
- [ ] The connection instructions tell the PA to propose taking a question kind out of the mandate when objections pile up in it; such a proposal is a new mandate proposal and needs the user's confirmation in the project
- [ ] `npm run verify` passes
