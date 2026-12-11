---
type: story
disposition: needs-info
---
# The operator offers a companion that watches setup and stage sessions

## Goal
During setup and each stage, the user can have a second agent beside the session that tells them what does not fit, with a suggested answer. oxolotl ships it, so the user installs nothing more.

## Context
- Origin: setup trial 2026-12-09/10. A second agent watched the operator and found many gaps the user had let through (unconfirmed premises, contradictions with earlier decisions, user answers that reached no record). The user rated it one of the most valuable parts of the trial.
- Decided with the user on 2026-12-10: the companion is a skill of its own in the repo oxolotl-skills and runs without oxolotl; oxolotl ships a pinned copy, so its one-step install stays one step.
- Waits for: the skill `companion` of oxolotl-skills with documented arguments for the session to watch and the findings file. Until it exists this story needs info.
- Bundled skills are installed by `oxo init` (`src/host/project-skills`); sessions start through `src/logic/agent-sessions.contract`; the operator's launch targets are in `src/host/ui-facade.contract/project-settings.ts`.
- Alternative to offer beside the companion (decided 2026-12-11): a cross-reader skill in oxolotl-skills (feature `cross-reader`) checks a proposal before the user sees a decision that is expensive to reverse, ideally on another model, and the user sees proposal and objections together; cheaper, since it runs only before such decisions. The operator offers both once the cross-reader exists.
- Design: deliberately without design (the offer is a question in the session; no new view).

## Acceptance criteria
- [ ] oxolotl ships a pinned version of the companion; `oxo init` installs it beside the bundled skills and removes it like them, and its output names the version
- [ ] At the start of setup and of each stage the operator offers the companion: it recommends it when the project's risk is medium or higher or not yet sized, and offers it otherwise; the offer says in one or two sentences what the companion does and that it costs about as much as the operator
- [ ] On yes, the companion starts as an agent session of its own beside the operator, with the operator's session and the project's findings file as arguments, without a further question to the user
- [ ] A stage started in a fresh session reads the open findings of the findings file and names them to the user before its first question
