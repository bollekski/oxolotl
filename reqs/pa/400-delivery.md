---
type: feature
blocked_by: [pa/300-autonomy]
---
# 4. Receive a working application through the PA

## Goal
The user can open and use the garden app from the PA conversation. Oxolotl connects the
checked revision to the delivered result and reports whether it works at the chosen destination.

## First demonstration
Starting with the conversation on a walk, the user requests the app, resolves a product
question and opens the delivered version. A failed delivery is visible to the user and
cannot be reported as a working app.

## Scope
The destination is the user's machine: the app runs there and the user opens it from their
phone over their private network, first adapter a tailnet (decision in `pa`, no running costs).
Public hosting comes later. Keep evidence of the required checks for the exact revision
outside the builder’s write access. Missing or failed checks prevent delivery. Confirm
that the user can open the result and perform the agreed garden task. A notification
alone cannot establish success. General merge automation and deployment to multiple
environments are outside this demonstration.

## To specify
Choose who approves delivery, the garden task and how to recover from
failure or a lost response without delivering twice.

## Next session
Interview the user on the points under "To specify" with `oxo-shape`, in a fresh session, the
way `pa/100-communication` was settled. For each product question offer the alternatives with
a recommendation. For an architecture question show each way with its benefits, costs and
consequences and let the user decide; do not ask for preferences. Record the decisions in this
feature.
