---
type: story
blocked_by: [pa/200-commissioning/010-new-project, pa/100-communication/030-exactly-once]
---
# Setup and shaping questions answered in the conversation

## Goal
The user answers the questions of setup and shaping in the PA conversation, can pause for hours
without any agent session waiting, and ends with shaped requirements in the new project.

## Context
The feature `pa/200-commissioning` holds the spec, the decisions on route, proposal and
prerequisites, and the acceptance of the whole feature. Read it before building. The security
rules of `pa/100-communication` hold here too. The PA used for acceptance is the user's PA (first
adapter: OpenAI Dots through MCP) and the garden app example.

- Builds on `010-new-project` (project, commission record, operator setup in the host terminal).
- Decision (user, 2026-12-14): the operator's questions take the question path of
  `pa/100-communication`: the same event, reply tool and exactly-once rule, with the operator as
  asker. There is no run and no coordinator.
- Route decision: oxolotl records every answer. The operator session ends after asking; the
  answer starts a new operator session from the record.
- Preparation runs through setup, the selected stages and shaping of the request. Without a
  mandate the PA recommends answers and groups decisions for confirmation.
- Changing files under `skills/` requires refreshing the copies (`AGENTS.md`, Skills).

## Why it fits a session
The question path exists from `pa/100-communication`; this story adds the operator as asker, the
record-based resumption and the changes to the operator skills: about 8–12 files with tests.

## Acceptance criteria
- [ ] Each question of setup, stages and shaping reaches the PA as an open question of the project with the operator as asker and the fields of `pa/100-communication` (context, recommendation with reason, effect of each option), the question text marked as untrusted content
- [ ] An answer given in conversation lands in the project's records (North Star, setup, requirements), which show that it came through the PA with its name
- [ ] Between a question and its answer no agent session of the commission runs; the answer starts the operator from the record and the preparation continues where it stopped (test)
- [ ] No question asks again what the request, the record or an earlier answer already settled
- [ ] The same question can be answered in the project; the first answer stands and the preparation continues once
- [ ] A reply for an operator question of another project, or for a question that is not open, is refused and changes nothing (tests)
- [ ] The preparation ends with shaped requirements in the project; no run has started
- [ ] `npm run verify` passes
