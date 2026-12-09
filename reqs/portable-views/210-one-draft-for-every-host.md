---
type: story
disposition: needs-triage
---
# One draft fixes a view for every host

## Goal
A view is drawn once as a draft, and every host (Orca's panel, the herdr app mod, later ones)
builds from that draft, so a host's view no longer needs a second round of design.

## Context
- Today: drafts under `docs/designs/` are HTML with `var(--orca-*)` colors
  (`.claude/rules/ui-drafts.md`); the herdr mod copies the look from the HTML view, the shots of
  Orca's panel and `docs/herdr-ui-guide.md`. Behavior that CSS carries (hover, animation, floating
  lists) got lost on the way and cost several rounds (user, 2026-12-09: map motion, horizontal
  layout, hover and the settings combobox missing in herdr).
- Not this week (user, 2026-12-09). Shape it before cutting: what a draft must state beyond the
  look (motion with durations and curves, hover and focus responses, overlays), in which
  host-neutral form, and which check finds a host view that leaves out part of its draft.
- Design: none yet; this story decides the form of drafts.

## Acceptance criteria
- [ ] A decision in `docs/adr/` names the form of a host-neutral draft and what it states about motion, hover, focus and overlays
- [ ] `.claude/rules/ui-drafts.md` and `.claude/rules/ui-herdr-app.md` follow that decision
- [ ] A check lists, for one view, every response of its draft that a host's view lacks
