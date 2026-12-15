---
type: story
review: required
built: 8486fb587a68ea9eec8e2cf6ddd098a97cfd4aee
---
# Shaping asks whether to build before how

## Goal
Before shaping a request into work, the operator settles with the user whether it should be built
at all and which assumption carries it, so an idea that the user's tools already cover, or that
rests on an unchecked assumption, does not become a work tree.

## Context
Lessons of 2026-12-14. The user shaped an epic for a personal assistant that operates oxolotl in
their name into five features and 22 stories in one day, then dropped it the same evening:

- The host's phone app already started sessions and runs remotely. Shaping looked only at
  oxolotl's code ("Inspect just enough code to establish what already works" in
  `skills/oxo-shape/SKILL.md`), never at the tools the user already has.
- The assumption that carried the epic (an assistant reaches a local service by voice, with push,
  without a public endpoint) was researched only after the cut. No provider met it.
- Four of five features were cut into stories at once, although the skill lets a feature start
  with a goal and a source reference.
- The interview asked how, never whether, and every recommendation pushed forward. The user's
  mottos: "Take your time, think." and "Don't chase every idea through agents into software."
- Model: the `grill-me` skill of Matt Pocock (repository `mattpocock/skills`), which questions a
  plan relentlessly before it is built. Read it and take over what fits. `oxo-shape` already lets
  the user choose an interview skill for step 1.
- The skill lies in `skills/oxo-shape/`; refresh the copies after changing it (`AGENTS.md`,
  Skills). Keep the axolotl principle of `north-star.md`: the change adds no step the user must
  take when the request is already clear and checked.

## What `grill-me` contributed
Read in version 1.3.1 of the repository: `grill-me`, which only starts `grilling`, the skill
`grilling` with the interview itself, and the documentation page of each.

Taken over:

- Facts are the agent's to look up, decisions are the user's. `oxo-shape` asks which tools the user
  has and finds out by itself what they deliver, because the user may not know: the host's phone
  app was such a case.
- Nothing stays silently assumed. `oxo-shape` narrows this to the one assumption that makes the
  work worthless if it is wrong, because that one sank the epic.
- Some questions cannot be settled by talking and need something to try. They lead to "check
  first" with research, a trial or a prototype.
- Nodding along is the failure of such an interview. Every recommendation therefore names the
  strongest argument against it. `grilling` itself gives only the recommended answer, which
  `oxo-shape` already did.

Left out:

- Rounds that ask every answerable question at once, with their numbered format. `oxo-shape` keeps
  one question at a time: the answer to whether decides if the questions on how are asked at all.
- Wording each question so that "yes" accepts the recommendation. It makes nodding along easier.
- Walking every branch of the design tree. `oxo-shape` ends once goal, scope, acceptance and the
  open choices are settled or handed to the builder, so a clear and checked request costs no extra
  step.
- The closing confirmation of a shared understanding. The user already confirms the level before
  anything is written.
- Keeping no record. The answers belong in the requirement, where a later session finds them.
- Calling the skill. `oxo-shape` ships with oxolotl and works without it; the user can still choose
  it for the interview.

## Reading of the criterion on epics
"Its assumption" in the fourth criterion is read as the assumption of the feature that waits. The
first feature is cut only after its own assumption is checked, so the other reading would never
hold a feature back.

## Why it fits a session
Wording changes in one skill (`SKILL.md`, maybe `levels.md`), compared against one model skill.

## Acceptance criteria
- [x] Before the interview on goal and scope, `oxo-shape` asks what the user does today and what the tools they already have (host, apps, services) deliver for the request, and records the answer in the requirement
  - evidence: `skills/oxo-shape/SKILL.md`, "Whether to build", first paragraph: settled before any question on goal and scope; step 3, first paragraph: recorded in the item. The questions are skipped only when the source or, for a fix, the code already answers them.
- [x] `oxo-shape` names the assumption the request rests on and the cheapest way to check it (research, trial, prototype); while it is unchecked, it cuts no stories and hands over the check as the next step
  - evidence: `skills/oxo-shape/SKILL.md`, "Whether to build": names the assumption and the cheapest check (research, trial, prototype), and cuts no stories until it is confirmed; step 4, first paragraph: the check is the handoff.
- [x] "Don't build" and "check first" are results `oxo-shape` offers, and every recommendation names the strongest argument against it
  - evidence: `skills/oxo-shape/SKILL.md`, "Whether to build": the results Build, Check first and Don't build; introduction: every recommendation names the strongest argument against it.
- [x] For an epic, `oxo-shape` cuts only the first feature into stories; the other features keep goal and source until the first is built or its assumption is confirmed
  - evidence: `skills/oxo-shape/SKILL.md`, step 3, Epic: only the first feature is cut into stories; every other keeps goal and source until the first is built or a check confirmed its own assumption.
- [x] The story records what was taken over from `grill-me`, what not, and why
  - evidence: This file, "What `grill-me` contributed": taken over, left out, each with its reason.
- [x] The copies of the skills are refreshed
  - evidence: `oxo init` from `src/host/cli/main.ts` installed both copies; `diff -r` of `skills/` against `.claude/skills/` and `.agents/skills/` finds no difference.
- [x] `npm run verify` passes
  - evidence: `npm run verify` exited 0: typecheck, lint (one warning in the untouched `mods/oxolotl/main.js`), 1786 tests in 140 files.
