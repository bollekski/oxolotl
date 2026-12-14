---
type: feature
blocked_by: [pa/200-commissioning]
---
# 3. Delegate work across projects within confirmed mandates

## Goal
The PA coordinates priorities across projects and answers delegated questions. Oxolotl
checks authority, runner capabilities and remaining budgets before starting work.
The mandate rules and garden app example in `pa` apply.

## First demonstration
The user confirms the PA’s interpretation of the garden app mandate. A product decision
still reaches the user. A competing project cannot spend the garden budget. A revoked
mandate or exhausted limit prevents further starts, including after a restart.

## Scope
Before confirmation and again at start, check the selected runner’s actual capabilities.
Distinguish guaranteed limits, delayed measurements and missing data. Explain unsupported
limits and offer alternatives as agreed in `pa`. Never count unknown usage as zero.

Keep human-only work out of agent tasks. Bind each start to the work and limits the user
authorized. Check for changes or revocation before further starts. Protect the record of
authority and decisions from the builder.

## To specify
Does a budget cover the PA's own usage at its provider, or only the factory's? Does the PA
under a mandate replace the deputy agent of `release-2/120-run-questions`?
Which actions does the garden mandate allow? How are usage already committed, delayed
measurements and changes during a run handled? How does the user inspect a decision?

## Next session
Interview the user on the points under "To specify" with `oxo-shape`, in a fresh session, the
way `pa/100-communication` was settled. For each product question offer the alternatives with
a recommendation. For an architecture question show each way with its benefits, costs and
consequences and let the user decide; do not ask for preferences. Record the decisions in this
feature and the mandate rules in `pa`.
