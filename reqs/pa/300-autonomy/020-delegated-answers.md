---
type: story
blocked_by: [pa/300-autonomy/010-mandate-proposal, pa/100-communication/030-exactly-once]
---
# The PA answers the questions its mandate grants

## Goal
Under the garden mandate the PA answers a technical question of a run itself, while a product
question still reaches the user, and every delegated answer is recorded with its mandate.

## Context
The feature `pa/300-autonomy` holds the decisions of the interview and the section "Mandates"
in `pa` the mandate rules. Read both before building. The security rules of
`pa/100-communication` hold here too. Acceptance uses a test MCP client in the PA's place and
the garden app example.

- Builds on `010-mandate-proposal` and on the question path with its exactly-once rule of
  `pa/100-communication/030-exactly-once`.
- The asker (worker through the coordinator, or the operator) marks each question with its kind,
  such as `product` or `technical`; the question format comes from
  `release-2/120-run-questions`. The coordinator brief (`src/logic/pipeline/coordinator-brief.ts`)
  and the operator skills tell the asker to mark it. Changing files under `skills/` requires
  refreshing the copies (`AGENTS.md`, Skills).
- An answer under a mandate differs from a relayed answer of the user: the PA states which one it
  sends, and oxolotl checks a delegated answer against the mandate.

## Why it fits a session
The kind field with its default, the mandate check on the reply path, the record of delegated
answers and the brief changes, with tests: about 8–10 files.

## Acceptance criteria
- [ ] A question carries the kind its asker marked; a question without a kind or with an unknown kind counts as `product` (test)
- [ ] Under an active mandate granting `technical`, the PA's delegated answer to a `technical` question is accepted and the work continues once
- [ ] A delegated answer to a `product` question, to a kind the mandate does not grant, or without an active mandate is refused; the question stays open for the user and nothing continues (tests)
- [ ] Every accepted delegated answer records the question, options, recommendation, answer, the PA's reason, the PA's name and the mandate; the project shows that the PA decided under that mandate, apart from answers it relayed for the user
- [ ] After the mandate is revoked, the PA's delegated answers are refused, and an open question it could have answered waits for the user, who can answer it in the project (test)
- [ ] The coordinator brief and the operator skills mark the kind of each question they forward
- [ ] `npm run verify` passes
