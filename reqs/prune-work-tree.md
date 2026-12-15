---
type: story
disposition: ready-for-human
---
# Prune the work tree with the user, starting from a view of the whole

## Goal
The user and every agent see the whole of oxolotl in one place, and the work tree holds only
features that this view justifies. The session goes through the features with the user and deletes
relentlessly; much of the tree has been stale from the day it was written.

## Context
Decided with the user on 2026-12-15, after a review of `release-2` that they found overwhelming.
This is a conversation with the user, in German, at feature level.

### What the user said (2026-12-15)
- **View of the whole, first.** Agents, and partly the user, lack the view of the whole. A living
  document makes transparent to both what otherwise sits only in the user's head. Oxolotl's users
  need the same, so it is a feature of oxolotl too. It is built before everything else.
- **Independence** matters to them everywhere; it is why components have contracts.
- **Cheaper development**: more building, less reviewing, with a known loss of quality.
- **The feature review stays** (`release-2/025-feature-review`).

Their raw notes are in `.notes/ideas.md` (untracked, main checkout only), section "wie behalten wir
das große ganze im blick?": features are built one by one, each with its own view, until the house
of cards collapses. The mechanism must leave sessions room instead of forcing them all in one
direction, with ADRs used extremely sparingly. Ideas there: someone who looks from above, suggests
improvements and revalues rules; milestone reviews, perhaps in loops.

### Points to raise
- `north-star.md` says "Quality is proven, not trusted" and has every delivery checked by someone
  other than its builder. Cheaper development loosens that. Ask what the new line is.
- Four of the five pipelines in `.oxolotl/pipelines/` use a reviewer that fixes its own findings
  and finishes the item; `claude-builder` also merges automatically. Ask whether that is the
  intended cheap path.
- An earlier project's living North Star grew by addenda until it held three layers of
  contradictions (`docs/kickoff-software-factory.md`). A living document therefore needs an owner, a
  moment at which it is rewritten, and a size limit.
- `north-star.md`, `docs/domain-model.md` and `docs/software-factory-roadmap.md` each hold a part of
  the whole. Ask whether the view extends or replaces one of them, so that no further document
  competes with them.

## Procedure
1. **View of the whole.** Settle with the user what it shows, who updates it and when, and how an
   agent comes to read it. Write the first version for oxolotl itself and commit it once the user
   approves it. Shape the product side as a feature with `oxo-shape` and make it the first to build.
2. **Prepare.** Read every epic and feature with undelivered work, its open stories, and the open
   stories, bugs and todos outside them. Check their claims against the code: several are stale.
3. **Decide per feature**, in batches of at most five. Show per feature, in bullets: what the user
   gets, the real case or stated wish behind it, the cost, and your recommendation (keep, shrink,
   merge into, delete) with its strongest counterargument. The default is delete: a feature stays
   only for a case that happened, a wish the user confirms now, or the view of the whole.
4. **Carry out each batch** before showing the next. Delete with `oxo remove`, as the user did in
   `dd8c0e3`; git keeps the text, and the commit message keeps the reason. First move anything worth
   keeping to the feature that survives, and repair every reference `oxo remove` lists. Replace a
   `blocked_by: [release-2]` with the actual prerequisite or remove it.
5. **Delivered features.** Show them once as a plain list and ask which the user never uses. Each
   one named becomes a story to remove it from the product.
6. **Order.** Agree on what is built next and delete the roadmap if the view has replaced it.

## Starting recommendations for `release-2`
From the review of 2026-12-15, by reading items and code, without running anything. The user has
confirmed only the feature review.

- **Merge into one feature, a merge with proof** (`020`, `030`, `040`, `050`): `oxo` runs the gates
  itself on the integrated state before a merge and says what prevents it. Gates cost no tokens, so
  this fits cheaper development. An objection stands until the next build, and a fix round repeats
  every verify step. `advance` reads settings from the checkout the run started from, as the
  automatic merge does. The changed-tests report covers all commits of a build, where
  `src/logic/pipeline/changed-tests.ts` compares only the last one with its parent.
  - `030` wants evidence outside the builder's write authority, while the epic postpones isolation:
    without isolation the builder can write anything the user can.
  - No pipeline of this repository has two verify steps, so `020` solves no case seen here.
- **Merge into one feature, questions reach the user** (`065`, `120`): a list of open questions and
  one user command for "run waits" and "run ended". Leave out the deputy, question classes and the
  other events. `120` is the only feature of the epic that cites a real incident. `delivery` refers
  to the events of `065`.
- **Merge into one feature, first steps** (`005`, `070`): correct the README, which still names
  `create-pipeline`, and name missing prerequisites before the first run.
- **Turn into single small items**: the run start refuses `ready-for-human`, which
  `src/logic/work/frontier.ts` lets through today; the operator skill routes a new request to
  shaping (`080`); the concrete audit findings in `100`, such as ids with a leading `-`.
- **Keep, find the cheapest form**: `025`. A closing story per feature needs no new kind of step, but
  someone has to add it; a pipeline step runs by itself.
- **Delete**: `010` (preview and start both reject a cycle; duplicate ids were the only difference
  found between their item checks), `090` (`oxo-shape` raises contradictions), `110` (agents have
  text search), `130` (`oxo-shape` does it with the user), the protected store and audit log of `100`.
- **`060`**: independence is a principle, so it belongs in the view of the whole and in tests rather
  than in a feature. Its story serves only `standalone`; decide the two together.

## Acceptance criteria
- [ ] A committed document shows the whole of oxolotl, the user has approved it, and it names who updates it and when
- [ ] The document states the user's line on independence and on the balance of building and reviewing, and `north-star.md` does not contradict it
- [ ] `AGENTS.md` leads every agent to the document
- [ ] The view of the whole for oxolotl's users is a feature with its first stories, ahead of all other open work
- [ ] The user has decided on every feature with undelivered work and every open story, bug and todo outside them, and the tree shows each decision
- [ ] The user has seen the list of delivered features, and each one they want removed has a story
- [ ] No remaining item waits for a whole release, and `oxo check` reports no finding
