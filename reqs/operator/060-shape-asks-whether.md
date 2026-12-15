---
type: story
review: required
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

## Why it fits a session
Wording changes in one skill (`SKILL.md`, maybe `levels.md`), compared against one model skill.

## Acceptance criteria
- [ ] Before the interview on goal and scope, `oxo-shape` asks what the user does today and what the tools they already have (host, apps, services) deliver for the request, and records the answer in the requirement
- [ ] `oxo-shape` names the assumption the request rests on and the cheapest way to check it (research, trial, prototype); while it is unchecked, it cuts no stories and hands over the check as the next step
- [ ] "Don't build" and "check first" are results `oxo-shape` offers, and every recommendation names the strongest argument against it
- [ ] For an epic, `oxo-shape` cuts only the first feature into stories; the other features keep goal and source until the first is built or its assumption is confirmed
- [ ] The story records what was taken over from `grill-me`, what not, and why
- [ ] The copies of the skills are refreshed
- [ ] `npm run verify` passes
