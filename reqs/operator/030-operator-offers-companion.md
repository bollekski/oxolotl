---
type: story
disposition: ready-for-agent
review: required
built: dfa61d7
verified: 3424761b81df132f92ee68a74f7de70db8940fde review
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
  - evidence: Reviewed dfa61d7: src/host/project-skills pins companion and cross-reader at one revision; oxo init installs both into .claude/skills and .agents/skills and reports skillVersions; test/cli/init.test.ts asserts it. npm run verify passed.
- [x] At the start of setup and of each stage the operator offers the companion: it recommends it when the project's risk is medium or higher or not yet sized, and offers it otherwise; the offer says in one or two sentences what the companion does and that it costs about as much as the operator
  - evidence: skills/operator/review.md#at-entry, called by skills/setup/SKILL.md before the interview and stage step 2: recommends the companion at medium, high or unassessed risk, offers it at low, and says what it does and that it costs about as much as the operator.
- [x] On yes, the companion starts as an agent session of its own beside the operator, with the operator's session and the project's findings file as arguments, without a further question to the user
  - evidence: oxo companion launches one runner agent in the project with the companion skill, --session <own terminal> and --findings .companion/findings.md; review.md runs it right after consent. test/cli/companion.test.ts checks the launch.
- [x] At the start of setup and each stage the operator offers the cross-reader beside the companion; when chosen, it checks proposals for expensive decisions and presents the objections with the proposal
  - evidence: review.md offers the cross-reader in the same entry question; guide.md applies review.md#before-an-expensive-decision before a proposal, which runs the cross-reader skill and shows its objections in the same message as the proposal.
- [x] A stage started in a fresh session reads the open findings of the findings file and names them to the user before its first question
  - evidence: skills/stage/SKILL.md opens by reading .companion/findings.md from the Git root and naming open findings with numbers before any question (review.md#open-findings).
