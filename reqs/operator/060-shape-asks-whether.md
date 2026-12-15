---
type: story
review: required
built: dc4f3c5a9dfd1441bf0e36fe5a040681bcead868
verified: f36a1890df0baf42c861c0e0624d133fea48d484 review
---
# Shaping asks whether to build before how

## Goal
Before shaping a request into work, the operator questions the user until both sides know what the
request is, what it rests on, what it changes and what is still open. The interview presses on
vague answers, shows gaps and states consequences, so the user has to think the idea through. An
idea that the user's tools already cover, or that rests on an unchecked assumption, does not become
a work tree.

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

- The design tree: `oxo-shape` keeps the open questions as a tree and asks the one whose answer
  unblocks the most others, so it never asks what depends on an answer it has not heard.
- Facts are the agent's to look up, decisions are the user's. The user may not know what their
  tools deliver: the host's phone app was such a case.
- Nothing stays silently assumed. `oxo-shape` names the one assumption that makes the work
  worthless if it is wrong, because that one sank the epic, and the topics (today, assumption,
  outcome, consequences, acceptance) are the branches every interview visits.
- Some questions cannot be settled by talking (`grill-me`: "ungrillable"). They become a check:
  research, a trial or a prototype.
- Nodding along is the failure of such an interview. Every recommendation names the strongest
  argument against it, and the agent presses on a vague answer.
- The end: the interview is done when nothing is left silently assumed and the user confirms that
  both sides understand the same. `oxo-shape` plays the request back in its own words.

Left out:

- Rounds that ask the whole frontier at once, with their numbered format. `oxo-shape` asks one
  question at a time: the user wanted a gentler interview than `grill-me`, and a long list of
  questions at once invites nodding along.
- Wording each question so that "yes" accepts the recommendation. It makes nodding along easier.
- Walking every branch for every request. A clear and checked request takes a short pass, so the
  interview adds no step the axolotl principle of `north-star.md` would not allow.
- Keeping no record. The playback, the assumption and the open points belong in the requirement,
  where a later session finds them.
- Calling the skill. `oxo-shape` ships with oxolotl and works without it; the user can still choose
  it for the interview.

## Reading of the criterion on epics
"Its assumption" in the epic criterion is read as the assumption of the feature that waits. The
first feature is cut only after its own assumption is checked, so the other reading would never
hold a feature back.

## Revision of 2026-12-15
The first build added only a gate before the old interview: three questions on whether to build.
The user's aim was a deep interview in the manner of `grill-me`, gentler, that makes the user think
the idea through and shows gaps and consequences. The criteria below replace the first set.

## Why it fits a session
Wording changes in one skill (`SKILL.md`, maybe `levels.md`), compared against one model skill.

## Acceptance criteria
- [x] `oxo-shape` keeps its open questions as a tree and asks one at a time, the one whose answer unblocks the most others, each with a recommended answer and the strongest argument against it; facts it looks up itself, decisions it puts to the user
  - evidence: Step 1 of skills/oxo-shape/SKILL.md separates fact lookup from user decisions and asks one question from the tree at a time, prioritizing the most dependencies, with a recommendation and its strongest objection.
- [x] The interview covers, in this order, what the user does today and what the tools they already have (host, apps, services) deliver for the request, the assumption the request rests on with the cheapest way to check it, the outcome and scope, the consequences, and acceptance; the agent states the consequences and the gaps and contradictions it finds without being asked, and presses on a vague answer
  - evidence: Step 1, Topics, orders current practice and available tools before the assumption and cheapest check, then scope, consequences and acceptance. The interview challenges vague answers and surfaces contradictions, gaps and consequences.
- [x] Before the result, `oxo-shape` plays the request back in its own words (what and why, today, assumption and whether it is checked, consequences, what stays open) and the user confirms it; the confirmed playback is recorded in the requirement
  - evidence: Play it back requires confirmation in the user's own conversation before the result and records the agent’s restatement, including existing tools and evidence or pending check, in the requirement or open point across all outcomes.
- [x] "Don't build" and "check first" are results `oxo-shape` offers beside "build", each recommendation with its strongest argument against it; while the assumption is unchecked it cuts no stories and hands over the check as the next step
  - evidence: Result offers Build, Check first and Don’t build with the strongest objection. Steps 1 and 4 prohibit stories pending confirmation and hand off the check with both possible outcomes.
- [x] For an epic, `oxo-shape` cuts only the first feature into stories; the other features keep goal and source until the first is built or its assumption is confirmed
  - evidence: Step 3, Epic, limits the initial cut to the first feature and retains goal and source for each other feature until the first is built or that other assumption is confirmed.
- [x] A request that is clear and checked gets a short pass: the agent states its understanding per topic and the user corrects it, with no question the source or the code already answers
  - evidence: Topics uses the playback itself for the short pass, allowing corrections per topic. Step 1 skips questions answered by source or code.
- [x] The story records what was taken over from `grill-me`, what not, and why
  - evidence: The story section What `grill-me` contributed explains the adopted decision tree and challenge techniques and why rounds, yes-by-default questions and mandatory traversal were omitted.
- [x] The copies of the skills are refreshed
  - evidence: After init, diff -r found no differences between skills/oxo-shape and either .agents/skills/oxo-shape or .claude/skills/oxo-shape.
- [x] `npm run verify` passes
  - evidence: npm run verify exited 0 with 1786 tests passing across 140 files outside the sandbox, which blocked subprocesses.
