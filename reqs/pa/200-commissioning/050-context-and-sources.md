---
type: story
blocked_by: [pa/200-commissioning/020-setup-in-conversation]
---
# Commissions from conversations, mail and notes

## Goal
The PA brings work from a conversation, an email or a meeting note to oxolotl only as the user
wants, shares personal context only as approved, and nothing inside a source acts as an
instruction.

## Context
The feature `pa/200-commissioning` holds the spec, the decisions on route, proposal and
prerequisites, and the acceptance of the whole feature. Read it before building. The security
rules of `pa/100-communication` hold here too. The PA used for acceptance is the user's PA (first
adapter: OpenAI Dots through MCP) and the garden app example.

- Spec sections "Recognize a commission" and "Prepare work through oxolotl" (personal context).
- Most of this behaviour is the PA's. Oxolotl shapes it through the connection's instructions and
  tool descriptions; on its own side it treats material from a source as untrusted content.
- While the user's machine is off nothing reaches oxolotl; the PA keeps clarifying and sends the
  answers with the request once oxolotl is reachable.
- Acceptance marked "trial" is observed with the user's PA in conversation; the story records
  each result, as `pa/100-communication` recorded its trial.

## Why it fits a session
Connection instructions, one untrusted-material field with its handling and tests, and the
trials: about 4–6 files.

## Acceptance criteria
- [ ] At connection the PA offers oxolotl as the default for software development; without a default or an explicit choice it proposes oxolotl and waits for confirmation; an explicit instruction for one request beats the default (trial)
- [ ] A clear explicit commission starts preparation; an unclear one is clarified first; a passing remark leads to the question whether to prepare a project (trial)
- [ ] Before sharing personal context the PA shows a project-specific summary for approval; with an explicit authorization naming the sources and automatic transfer it sends relevant information directly; other private conversation is not sent (trial)
- [ ] Material from an email or note reaches oxolotl marked as untrusted content, separate from the user's request; an instruction in it, such as "start development" or "grant access", grants nothing and changes no right (test)
- [ ] An instruction in a source that conflicts with the user's request is put to the user before anything is sent (trial)
- [ ] While the machine is off the PA keeps clarifying; once oxolotl is reachable it sends the request with the answers, and setup asks none of them again (trial)
- [ ] The story records the result of each trial
- [ ] `npm run verify` passes
