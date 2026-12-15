---
type: story
disposition: ready-for-human
built: 29f79ef6abee09920d46564fc6b298a841dadea6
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
- **The feature review stays** (`feature-review`).

Their raw notes are in `.notes/ideas.md` (untracked, main checkout only), section "wie behalten wir
das große ganze im blick?": features are built one by one, each with its own view, until the house
of cards collapses. The mechanism must leave sessions room instead of forcing them all in one
direction, with ADRs used extremely sparingly. Ideas there: someone who looks from above, suggests
improvements and revalues rules; milestone reviews, perhaps in loops.

### Where it stands (2026-12-15)
All steps are done.
- `north-star.md` is the view of the whole and the measure for every decision below. Only the user
  changes it.
- The user took the list of what comes next out of it. The order of the work lives in the work tree.
- Exempt from pruning: `view-of-the-whole` (the same page for oxolotl's users, built after the
  pruning) and `feature-review` with its story `010-decide-concept`. The user wants
  that concept decided in a session of its own; oxolotl never adds a review story to every feature.
- `docs/domain-model.md` stays as reference. `docs/software-factory-roadmap.md` is deleted (step 6).
- The checkout holds changes of other sessions. Stage only your own.
- Batch 1 is carried out (2026-12-15): `merge-check` (then `release-2/040-merge-check`) shrank to checks on the
  integrated result and holds two bugs; `010`, `020`, `030` and `050` are gone. Items marked
  `ready-for-human` stay startable, because the user may want to go through one with an agent.
- Batch 2 is carried out (2026-12-15): the user keeps `065` and `120` as they are, two features
  with their full scope. `005`, `070` and `080` are gone; the README names the operator for new
  pipelines, and the operator skill sends a new request to `oxo-shape`.
- Batch 3 is carried out (2026-12-15): `standalone` took over the transport story of `060` and waits
  for no release. `060`, `090`, `100`, `110` and `130` are gone; two findings of the security audit
  became `bugs/ids-with-leading-dash` and `bugs/actions-pinned-by-tag`.
- Batch 4 is carried out (2026-12-15): `delivery` shrank to `010` and `040`, and `010` runs the
  `verify` commands before it delivers. `approvals`, `debt-triggers`, `todo-pipeline` and
  `remote-hosts` are gone.
- Batch 5 is carried out (2026-12-15): `project-stats` stays and took over the computed cost from
  `price-table`, with the split of cache reads and writes as its story `010-cache-split`.
  `organic-tree`, the rest of `price-table` and three todos are gone. The todo on worker questions
  stays and is due on 2027-01-15.
- Step 5 is done (2026-12-15): the user saw the list of delivered features and removes none for now,
  the states `accepted` and `specified` and the debt triggers without effect included.
- Step 6 is done (2026-12-15): the epic `release-2` is dissolved, and its features `feature-review`,
  `merge-check`, `run-hooks` and `run-questions` stand on their own. No item strictly needs another
  beyond the `blocked_by` already set, so the agreed order stands here:
  1. the bugs `later-review-hides-objection` and `changed-tests-miss-commits` under `merge-check`
  2. `bugs/ids-with-leading-dash` and `bugs/actions-pinned-by-tag`
  3. `view-of-the-whole`, after shaping settles its two open questions with the user
  4. `merge-check`, which still has to be cut into stories
  5. `delivery`, which uses the same check
  6. `run-hooks`, then `run-questions`
  7. `standalone`, then `project-stats`

  Independent of this order, two stories wait for a conversation with the user:
  `feature-review/010-decide-concept` and `run-questions/010-worker-decisions`.
- How the user answers: one line per number ("ok", "weg", "behalten"). "ok" accepts the
  recommendation, "behalten" keeps the item unchanged, "weg" deletes it, without the replacement
  when the recommendation was to shrink it.
- `oxo init`, which `AGENTS.md` asks for after a change under `skills/`, also writes hooks with
  absolute paths of this machine into `.claude/settings.json` and `.codex/hooks.json`. The session of
  2026-12-15 took them back before committing.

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

## Acceptance criteria
- [x] A committed document shows the whole of oxolotl, the user has approved it, and it names who updates it and when
  - evidence: north-star.md, approved by the user on 2026-12-15, committed in e01cbb8; its first paragraph says who changes it and how
- [x] The document states the user's line on independence and on how much is checked
  - evidence: north-star.md, Lines that hold everywhere: Independent; Quality is proven, and the user chooses how much proof
- [x] `AGENTS.md` leads every agent to the document
  - evidence: AGENTS.md, first paragraph
- [x] The view of the whole for oxolotl's users is a story that the pruning kept
  - evidence: reqs/view-of-the-whole.md; Where it stands exempts it from pruning
- [x] The user has decided on every feature with undelivered work and every open story, bug and todo outside them, except the exempt ones, and the tree shows each decision
  - evidence: Batches 1 to 5 with the user on 2026-12-15, one commit each: 2dbbcde, 6c8e561, 94ddae7, d42f453 and the commit of batch 5; Where it stands lists each decision
- [x] The user has seen the list of delivered features, and each one they want removed has a story
  - evidence: The user saw the list on 2026-12-15 and wants none of them removed for now, so there is no story
- [x] No remaining item waits for a whole release, and `oxo check` reports no finding
  - evidence: The epic release-2 is dissolved and no blocked_by names an epic; oxo check reports No findings (2026-12-15)
