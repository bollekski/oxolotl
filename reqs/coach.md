---
type: feature
refs: [docs/coach.md]
---
# A coach improves the user's own factory from its runs

## Goal
oxolotl offers a coach with which a user continuously improves their own factory: the step
briefs, rules, pipeline settings, gates and the way items are written. The coach reads what the
runs left behind, proposes one change at a time as a candidate, measures it against an answer key
of finished items, and the user approves or refuses it with one answer. oxolotl is built with
itself, so oxolotl's own factory is the first that the coach improves.

## Context
Noted on 2026-12-04 from a conversation about self-improving agents (concept: `docs/coach.md`). Not yet shaped into stories.

- Today the pipeline improves only the product: `build`, `verify` and `fix` work on one item.
  How the next item is built changes only when a human edits a brief or a rule by hand, as in
  `lehre.md`.
- The coach is the outer loop beside the pipeline, not a step in it. Generator and verifier exist
  already; the coach, the candidate and the answer key are new.
- A candidate changes what the agents read, from step brief over rules, context and how items
  are written to pipeline settings and new gates. Factory code it cannot change; there it
  proposes a bug.
- The answer key is a replay set of finished items with hidden tests from the accepted merge, and
  a second set of builds with planted defects that measures the verifier.
- Default autonomy is level 2: the coach proposes, the human decides. Level 3 only where a hard
  measure decides alone.
- Rights, not instructions, keep the coach away from the replay set, the run records and the
  verify brief. A step file declares them in its frontmatter (`writes: none` or globs), and the
  runner adapter enforces them. A step file stays the neutral agent definition; no separate
  agent layer.
- The first kind of candidate is one changed step file.

## Open
The open questions of `docs/coach.md`. A first slice for dogfooding could be level 2 by hand:
a coach session reads the run records of oxolotl and proposes one candidate with its evidence,
before replay and scoring exist.
