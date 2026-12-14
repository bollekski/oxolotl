---
type: story
blocked_by: [pa/300-autonomy/040-budget-limits, pa/300-autonomy/050-decision-report]
disposition: ready-for-human
---
# The garden mandate with the user's PA

## Goal
The first demonstration of `pa/300-autonomy` runs with the user's PA (first adapter: OpenAI Dots
through MCP) and the garden app, and the story records what it showed.

## Context
The feature `pa/300-autonomy` holds the decisions of the interview and the section "Mandates"
in `pa` the mandate rules. Read both before building. The security rules of
`pa/100-communication` hold here too. Acceptance uses a test MCP client in the PA's place and
the garden app example.

- Stories 010–050 were checked against a test MCP client; this story checks the same with the
  real PA in conversation, the way `pa/100-communication` recorded its trial.

## Why it fits a session
One guided trial with the user; no code unless the trial finds a defect, which becomes a bug.

## Acceptance criteria
- [ ] The user says "Kümmere dich um meine Garten-App. Du hast diesen Monat 50 Euro Budget. Frag mich nur bei fachlichen Entscheidungen."; the PA proposes the translation of `pa`, explains why the €50 limit is unsupported, proposes a token or time budget per calendar month and says that its own usage does not count
- [ ] The user confirms in the project; the PA answers a technical question itself and passes a product question on to the user
- [ ] A run in a second project with its own mandate does not spend the garden budget
- [ ] After revocation, or with the budget used up, nothing further starts, also after a restart of the host
- [ ] The PA reports its delegated decisions grouped, and an objection is recorded
- [ ] The story records each result with its date
