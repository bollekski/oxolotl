---
type: feature
blocked_by: [pa/300-autonomy]
---
# 4. Receive a working application through the PA

## Goal
From the PA conversation the user asks for the current checked version of a project, receives
a link to the delivered result and confirms that it works. Oxolotl starts the project's own
delivery, keeps a failed delivery visible and never reports one as working.

## First demonstration
The demonstration project is famOS, an existing project with its own delivery command
(`famOS --deploy`: build, start on a home server, serve it in the user's tailnet). Starting
with the conversation on a walk, the user asks for the current version of famOS, receives the
link, opens it on their phone and confirms in the conversation that it works. A failed delivery
reaches the user with its cause and cannot be reported as a working app.

The garden app stays the example of stages 1–3. It is a demonstration vehicle, not a
requirement of oxolotl; this stage uses famOS because it already has a delivery of its own.

## Decisions (user interview, 2026-12-14)

- Approval: the user asks for every delivery explicitly in the conversation. Delivery is no
  mandate action; nothing is delivered automatically after a merge.
- Delivery belongs to the project. The project names its delivery command in its settings, the
  way it names `verify`. The command decides target, strategy (replace, or start beside the old
  version and switch), its own checks of start, reachability and revision, and how to go back.
  Oxolotl knows no hosting, network or process manager.
  - Rejected: an agent delivering through the `deliver` skill mapping, because every delivery
    would cost tokens and depend on the model; a delivery adapter inside oxolotl, because it
    binds oxolotl to one kind of app and one network product.
- Oxolotl's part: start the project's command on the user's request with the revision to
  deliver, keep the outcome (failed, or provided with the address the command reports), report
  it through the PA and record the user's confirmation.
- Two states of a successful delivery: **provided** (the command succeeded, the PA sends the
  link) and **confirmed** (the user says in the conversation that it works). Without an answer
  the delivery stays provided. A notification alone never makes it confirmed.
- The first destination is whatever the project's command delivers to. No running costs (decision
  in `pa`) still holds.

## Open decisions (user postponed, 2026-12-14)

1. What makes a revision checked. The scope requires evidence of the required checks for the
   exact revision outside the builder's write access, and no delivery without it. Ways shown to
   the user: take today's `verified` items of the merged run (violates the scope: the builder
   writes the verdict); pull `release-2/030-check-evidence` forward (large, and `release-2` is
   blocked by this feature); let the local service run the project's `verify` commands on a
   clean checkout of the revision and keep the result outside every repository (small, no model,
   tests run again before each delivery).
2. How to recover from a lost response of the delivery command or of the PA without delivering
   twice.

## Scope
General merge automation, deployment to several environments, recovery strategies inside
oxolotl and public hosting are outside this feature. Setting up famOS with oxolotl is a
prerequisite of the demonstration, not work of this repository.

## Decisions (user, 2026-12-14, cut)

- Cut into five stories (below). `010` delivers from the host terminal, `020` carries request,
  link and confirmation through the PA. `030` and `040` wait for the two open decisions
  (open points 1 and 2 in `.oxolotl/open-points.md`). `050` is the demonstration with famOS.

## Stories

1. `pa/400-delivery/010-delivery-command`: Deliver the project's checked version from the terminal
2. `pa/400-delivery/020-delivery-in-conversation`: Ask for a delivery in the conversation and confirm it
3. `pa/400-delivery/030-checked-revision`: Deliver only a checked revision
4. `pa/400-delivery/040-no-double-delivery`: A lost response delivers nothing twice
5. `pa/400-delivery/050-famos-acceptance`: Deliver famOS through the user's PA
