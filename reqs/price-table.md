---
type: feature
blocked_by: [run-report, report-cache-split, release-2]
refs: [docs/evolution.md]
---
# Price table: cost from tokens

## Goal
The run report shows a computed cost for every step, also when the agent reports only tokens: oxolotl converts tokens into cost with a price table per model, and the operator keeps the table current with one button.

## Context
Decided by the user on 2026-12-04 while shaping `run-report`: a run report shows cost only where the agent reports it. This feature adds computed cost.

- Decided by the user on 2026-12-04: the table computes the cost of every step, also where the agent reports one, so that steps of different agents compare by the same method. The report shows the computed cost beside the reported cost and keeps both apart.
- Prices change, so the table needs upkeep. A button in the UI sends a research agent that looks up the current price per model and updates the table (operator principle, `north-star.md`).
- Open: whether an agent prices cache writes by their lifetime, which the report would then have to state apart.
- Open: where the table lives, how the operator checks the agent's result before it takes effect, and the draft of the button and its states (`.claude/rules/ui-drafts.md`).
