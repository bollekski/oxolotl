---
type: story
disposition: ready-for-human
---
# Decide with the user how a feature is reviewed at its end

## Goal
The user can build the stories of a feature cheaply, with builds only, then review the feature as
a whole and accept it if they want. This story decides the concept with the user; building it
comes in stories of its own.

## Context
Source: conversation with the user, 2026-12-15.

- It is a possibility the user chooses. oxolotl never adds a review story to every feature on
  its own (user, 2026-12-15).
- A pipeline with only a build step already builds without a review. The builder then runs the
  gates alone, and nobody else confirms them.
- The parent feature holds the earlier decisions of 2026-12-13 (trigger, findings, a step and no
  hook) and its open points. Check with the user whether they still hold.

## Questions to settle
- Where does the review live: a story the user asks for, a step of the pipeline, or an action on
  the feature?
- Who reviews, an agent, the user or both, and what does accepting a feature record?
- What happens with the findings, and with a story added after the review?
- What does the user see of a feature that was built and not reviewed yet?

## Acceptance criteria
- [ ] The user has decided each question above, and the parent feature records the decisions
- [ ] The parent feature has the stories that build the concept
