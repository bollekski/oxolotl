---
type: story
disposition: ready-for-agent
review: required
built: dfa61d7
---
# The operator offers a companion that watches setup and stage sessions

## Goal
During setup and each stage, the user can have a second agent beside the session that tells them what does not fit, with a suggested answer. oxolotl ships it, so the user installs nothing more.

## Context
- Origin: setup trial 2026-12-09/10. A second agent watched the operator and found many gaps the user had let through (unconfirmed premises, contradictions with earlier decisions, user answers that reached no record). The user rated it one of the most valuable parts of the trial.
- Decided with the user on 2026-12-10: the companion is a skill of its own in the repo oxolotl-skills and runs without oxolotl; oxolotl ships a pinned copy, so its one-step install stays one step.
- The companion accepts `--session <hint>` and `--findings <file>`. Its default findings file is `.companion/findings.md` in the watched project.
- Bundled skills are installed by `oxo init` (`src/host/project-skills`); sessions start through `src/logic/agent-sessions.contract`; the operator's launch targets are in `src/host/ui-facade.contract/project-settings.ts`.
- Alternative to offer beside the companion (decided 2026-12-11): a cross-reader skill in oxolotl-skills (feature `cross-reader`) checks a proposal before the user sees a decision that is expensive to reverse, ideally on another model, and the user sees proposal and objections together; cheaper, since it runs only before such decisions. The operator offers both once the cross-reader exists.
- The removal action for both skills is covered by `catalog-review/010-skill-consent` (user decision, 2026-12-11).
- Design: deliberately without design (the offer is a question in the session; no new view).

## Acceptance criteria
- [x] oxolotl ships pinned copies of the companion and cross-reader; `oxo init` installs them beside the bundled skills and reports their version
  - evidence: oxo init --json copied both skills into .claude/skills and .agents/skills and reported de671a111fd3e5f36d9b58ff1e1f3d8cefb6ac2a. test/cli/init.test.ts asserts the bundle and version.
- [x] At the start of setup and of each stage the operator offers the companion: it recommends it when the project's risk is medium or higher or not yet sized, and offers it otherwise; the offer says in one or two sentences what the companion does and that it costs about as much as the operator
  - evidence: skills/setup/SKILL.md and skills/stage/SKILL.md call the shared entry instructions in skills/operator/review.md. The instructions cover all risk levels and state the companion cost. Inspected in the installed copies.
- [x] On yes, the companion starts as an agent session of its own beside the operator, with the operator's session and the project's findings file as arguments, without a further question to the user
  - evidence: test/cli/companion.test.ts runs the built CLI and checks one runner launch for the calling terminal, project and findings path. skills/operator/review.md calls it immediately after consent.
- [x] At the start of setup and each stage the operator offers the cross-reader beside the companion; when chosen, it checks proposals for expensive decisions and presents the objections with the proposal
  - evidence: skills/operator/review.md offers the cross-reader at entry and defines the expensive-decision check. skills/operator/guide.md calls that check before the proposal is shown. Inspected in the installed copies.
- [x] A stage started in a fresh session reads the open findings of the findings file and names them to the user before its first question
  - evidence: skills/stage/SKILL.md makes reporting open findings its first step from the Git root. skills/operator/review.md names the file and what the operator reports. Inspected in the installed copies.
