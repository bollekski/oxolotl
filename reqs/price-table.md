---
type: feature
blocked_by: [run-report]
refs: [docs/evolution.md]
---
# Price table: cost from tokens

## Goal
The run report shows the cost of every step, also when the agent reports only tokens: oxolotl converts tokens into cost with a price table per model, and the operator keeps the table current with one button.

## Context
Decided by the user on 2026-12-04 while shaping `run-report`: a run report shows cost only where the agent reports it. This feature adds cost for the other steps.

- Prices change, so the table needs upkeep. A button in the UI sends a research agent that looks up the current price per model and updates the table (operator principle, `north-star.md`).
- Open: where the table lives, how the operator checks the agent's result before it takes effect, and the draft of the button and its states (`.claude/rules/ui-drafts.md`).
