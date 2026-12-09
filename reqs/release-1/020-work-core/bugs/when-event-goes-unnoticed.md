---
type: bug
disposition: needs-triage
---
# A todo that waits for an event goes unnoticed when the event occurs

## Observed

In a trial project, stage 3 added a todo with `when: the stack decision (stage 5) is recorded as an ADR`.
Stage 5 then recorded that decision. Nothing surfaced the todo: `oxo next` did not list it, and
`oxo status` showed it only as open with `due` half a year ahead. The agent that had just met the
condition noticed it only by chance and asked the user to change the trigger. Two more todos of the
same project wait for answers from the client and would go unnoticed the same way.

## Expected

An event that a todo waits for brings the todo up when it occurs, without the user remembering it.
Nobody reads `when`, least of all at the moment its event occurs.

## Context

- `src/logic/work/todos.ts`: a todo with `when` and no `due` gets `due` 182 days ahead
  (`whenHorizonDays`), so it cannot wait forever. Until then the frontier hides it, and `when` is
  free text that no command or agent evaluates.
- `docs/domain-model.md`, "Work items": Todo with `source`, `created`, `due`, `when`, `done`.
- Found during a setup trial of the operator (2026-12-09). The user's verdict: not the agent's
  fault; the flaw lies in how todos wait.
- Open for triage: which records or steps can tell that an event occurred (a stage reached, an
  item delivered, a file written), and whether free-text events stay allowed.

## Acceptance criteria

- [ ] An agent whose work meets the event of an open todo learns of that todo in the same session, without the user naming it
- [ ] A todo whose event occurred is listed by `oxo next` before its half-year horizon
- [ ] A todo whose event has not occurred stays out of the frontier until its `due`
