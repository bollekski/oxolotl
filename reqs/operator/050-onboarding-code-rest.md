---
type: story
disposition: ready-for-agent
built: 6b9763e5eb3fb69469b5d975e32b8d488d107b91
review: required
verified: b1b695e2b043587b7f282baa7107bf5d688e20d5 review
---
# Settings for folders and decisions, one stage for principles and rules, rules through the settings

## Goal
The code catches up with the concept round's decisions that skills alone cannot carry.

## Context
- Origin: concept round 2026-12-10/11 after the setup trial (protocol in `.notes/setup-protocols/2026-12-09-baeckerei-krume.md`, ignored by Git). The skills part is `operator/040-onboarding-skills-revision`.
- Places that name `north-star.md` in the Git root: `skills/setup/next-step.md:15`, `skills/stage/1-north-star.md:3,7`, `src/data/document-store.markdown/tags.ts:13`, `src/host/cli/agent-instructions.ts:31`, `skills/operator/concepts.md:68`.
- Stage scope today: `src/logic/scale/size.ts`. Size table in `reqs/release-1/085-size-scale.md` (s: 1-3, 5) disagrees with the code.
- Not needed for the first release; triage decides.

## Acceptance criteria
- [x] **Folders (12-11 10:31).** oxolotl fixes only `.oxolotl/`. Two settings, `work` for work items and `docs` for everything the stages write; setup derives both from the repo (empty repo: named in the report; existing repo: one question). Inside `docs` a document is recognised by frontmatter: decisions are `NNNN-slug.md` with `category` anywhere under `docs`, numbers unique across `docs`, `ADR-NNNN` resolves over all subfolders; a stage writes a decision where decisions already lie, else where setup proposes. Rule packages default to `<docs>/rules/`. No other new setting.
  - evidence: Review: docs setting parsed in src/data/project-settings.json/context.ts (docsOf), decisions found recursively by NNNN-slug.md with category in src/data/document-store.markdown/catalog.ts, duplicate numbers fail loud (checked by hand: check names both files); skills/setup/SKILL.md asks once in an existing repo and names defaults in an empty one; skills/stage/project-records.md places decisions; test/data/document-store.test.ts.
- [x] **North star (12-11 10:31).** Recognised by `kind: north-star` in the Git root or under `docs`, derived in an existing repo (e.g. `handbuch/ziel.md` with `docs` set to `handbuch`); every place listed above reads the recognised file, the first cut of an epic included.
  - evidence: Review: catalog.ts recognises kind: north-star in any Git-root Markdown file and under docs; stages.test.ts covers produktziel.md at the root with docs handbuch; skills/setup/next-step.md, skills/stage/1-north-star.md, skills/operator/concepts.md and agent-instructions.ts read the recognised file.
- [x] **One stage for principles and rules (12-11 09:27).** Stages 6 and 7 merge into one stage (principles, gates and rule packages), the stages are renumbered 1-6 in code, the `stages` setting, skills and docs; the scope stays as today: rule packages for every project, principles and gates from size `m` or risk `medium`.
  - evidence: Review: projectStages is 1-6, skills/stage/6-principles.md merges principles, gates and rule packages, 7-rules.md removed, rulesStageReached requires principles and gates from size m or risk medium; stages.test.ts and scale.test.ts cover it.
- [x] **Rules (12-11 09:36).** `rules` in `.oxolotl/oxolotl.json` is the single source of adopted rule packages; the AGENTS.md line `oxo init` writes tells agents to read the files `rules` lists instead of pointing at `docs/rules/`.
  - evidence: Review: agent-instructions.ts writes 'Read the rule package files listed in rules in .oxolotl/oxolotl.json'; init.test.ts asserts the line; no docs/rules/ pointer remains in src or skills.
- [x] **Decide much or little (12-11 09:41).** A setting in `.oxolotl/oxolotl.json` holds setup's answer; `check` validates it; the operator writes it only when the user wants a change to last.
  - evidence: Review: decisionPreference much|little validated by check as invalid-setting (stages.test.ts), documented in docs/cli-json.md; skills/operator/guide.md writes it only for a lasting change.
- [x] `npm run verify` passes.
  - evidence: npm run verify passed after the review fixes: 134 files, 1752 tests.

## Addendum

Size proposals retain the stages the code proposed at triage, with the combined stage taking
the place of stages 6 and 7. In particular, size `s` still proposes architecture and stack.
The user confirmed that there are only test projects and opted out of a stage migration.
