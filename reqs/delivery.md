---
type: feature
---
# Deliver a project's checked version with its own delivery command

## Goal
On the user's request oxolotl starts the project's own delivery command for the current checked
version, keeps the outcome outside every repository and reports it. A failed delivery stays
visible and is never reported as working.

## Example
famOS is an existing project with its own delivery command (`famOS --deploy`: build, start on
a home server, serve it in the user's tailnet). The user starts the delivery in the host, also
from the host's app on their phone, opens the reported address on the phone and confirms that it
works. A failed delivery shows its cause and cannot be confirmed.

## Context
- Source: milestone M5 (deployment) of `docs/software-factory-roadmap.md`; `release-2` leaves
  deployment out.
- Shaped on 2026-12-14 as part of an epic for a personal assistant that the user dropped the same
  day. The decisions below do not depend on it.

## Decisions (user, 2026-12-14)
- The user asks for every delivery explicitly. Nothing is delivered automatically after a merge.
  A delivery after every completed feature is the user's own action on the run events of
  `release-2/065-run-hooks`, outside this feature.
- Delivery belongs to the project. The project names its delivery command in its settings, the
  way it names `verify`. The command decides target, strategy (replace, or start beside the old
  version and switch), its own checks of start, reachability and revision, and how to go back.
  Oxolotl knows no hosting, network or process manager.
  - Rejected: an agent delivering through the `deliver` skill mapping, because every delivery
    would cost tokens and depend on the model; a delivery adapter inside oxolotl, because it
    binds oxolotl to one kind of app and one network product.
- Oxolotl's part: start the project's command on the user's request with the revision to
  deliver, keep the outcome (failed, or provided with the address the command reports), report
  it and record the user's confirmation.
- Two states of a successful delivery: **provided** (the command succeeded and reported an
  address) and **confirmed** (the user confirms that it works). Without the user's confirmation
  the delivery stays provided.
- The destination is whatever the project's command delivers to. Oxolotl hosts and pays for
  nothing.

## Open decisions (user postponed, 2026-12-14)
1. What makes a revision checked. The scope requires evidence of the required checks for the
   exact revision outside the builder's write access, and no delivery without it. Ways shown to
   the user: take today's `verified` items of the merged run (violates the scope: the builder
   writes the verdict); build on `release-2/030-check-evidence` (large); let oxolotl run the
   project's `verify` commands on a clean checkout of the revision and keep the result outside
   every repository (small, no model, tests run again before each delivery).
2. How to recover from a lost response of the delivery command without delivering twice.

Both are listed in `.oxolotl/open-points.md`.

## Scope
General merge automation, deployment to several environments, recovery strategies inside
oxolotl and public hosting are outside this feature. Setting up famOS with oxolotl is a
prerequisite of the demonstration, not work of this repository.

## Stories
1. `delivery/010-delivery-command`: Deliver the project's current version from the terminal
2. `delivery/020-checked-revision`: Deliver only a checked revision
3. `delivery/030-no-double-delivery`: A lost response delivers nothing twice
4. `delivery/040-famos-acceptance`: Deliver famOS and confirm it from the phone
