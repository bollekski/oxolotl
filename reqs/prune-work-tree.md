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
  need the same, so it is a feature of oxolotl too (`view-of-the-whole`).
- **Independence** matters to them everywhere; it is why components have contracts.
- **The user chooses how much is checked.** oxolotl offers a cheap way, such as stories that are only
  built, beside the thorough one. It is an option for oxolotl's users, not a general loosening.
- **Deployment** belongs to a software factory and is still to come.
- **The feature review stays** (`release-2/025-feature-review`).

Their raw notes are in `.notes/ideas.md` (untracked, main checkout only), section "wie behalten wir
das große ganze im blick?": features are built one by one, each with its own view, until the house
of cards collapses. The mechanism must leave sessions room instead of forcing them all in one
direction, with ADRs used extremely sparingly. Ideas there: someone who looks from above, suggests
improvements and revalues rules; milestone reviews, perhaps in loops.

### Where it stands (2026-12-15)
Step 1 is done; start at step 2.
- `north-star.md` is the view of the whole and the measure for every decision below. Only the user
  changes it.
- The user took the list of what comes next out of it. The order of the work lives in the work tree.
- Exempt from pruning: `view-of-the-whole` (the same page for oxolotl's users, built after the
  pruning) and `release-2/025-feature-review` with its story `010-decide-concept`. The user wants
  that concept decided in a session of its own; oxolotl never adds a review story to every feature.
- `docs/domain-model.md` stays as reference. `docs/software-factory-roadmap.md` goes in step 6.
- The checkout holds changes of other sessions. Stage only your own.

## Procedure
1. **View of the whole.** Done, see above.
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
6. **Order.** Agree on what is built next, record it in the work tree with `blocked_by` where one
   item needs another, and delete `docs/software-factory-roadmap.md` with every reference to it.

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
- **Keep**: `025`, see "Where it stands".
- **Delete**: `010` (preview and start both reject a cycle; duplicate ids were the only difference
  found between their item checks), `090` (`oxo-shape` raises contradictions), `110` (agents have
  text search), `130` (`oxo-shape` does it with the user), the protected store and audit log of `100`.
- **`060`**: independence is a principle, so it belongs in the view of the whole and in tests rather
  than in a feature. Its story serves only `standalone`; decide the two together.

## Acceptance criteria
- [x] A committed document shows the whole of oxolotl, the user has approved it, and it names who updates it and when
  - evidence: north-star.md, approved by the user on 2026-12-15, committed in e01cbb8; its first paragraph says who changes it and how
- [x] The document states the user's line on independence and on how much is checked
  - evidence: north-star.md, Lines that hold everywhere: Independent; Quality is proven, and the user chooses how much proof
- [x] `AGENTS.md` leads every agent to the document
  - evidence: AGENTS.md, first paragraph
- [x] The view of the whole for oxolotl's users is a story that the pruning kept
  - evidence: reqs/view-of-the-whole.md; Where it stands exempts it from pruning
- [ ] The user has decided on every feature with undelivered work and every open story, bug and todo outside them, except the exempt ones, and the tree shows each decision
- [ ] The user has seen the list of delivered features, and each one they want removed has a story
- [ ] No remaining item waits for a whole release, and `oxo check` reports no finding
