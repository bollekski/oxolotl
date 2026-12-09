---
type: story
---
# Measure what the herdr kit offers for motion, floating lists and hover

## Goal
The stories 180 to 200 know, from measurement, which kit calls draw the map's motion, a list
that floats over the view and a hover that reveals parts of a row.

## Context
- Slim spike: a throwaway mod in the scratchpad, no product code, at most two hours. The only
  deliverable is new lines in `docs/herdr-facts.md`, each with app version and date as the
  file's other lines carry them.
- API source: `gpui-kit.d.ts` of the installed app (`herdr-app check` writes it into a mod's
  folder) and `AGENTS.md` of the app. Read the types first; measure only what the types leave
  open.
- Known already (`docs/herdr-facts.md`): nodes as `absolute()` boxes in a `relative()` field,
  edges with `window.paint_path(PathBuilder…)`, a `cx.timer` exists, `.hover(style => …)` works
  on a box.
- The user accepts nothing here; the session checks mechanically with `herdr-app check` and
  `herdr-app shot` of the scratch mod.
- Design: deliberately without design.

## Acceptance criteria
- [ ] `docs/herdr-facts.md` states how a mod redraws a view 24 times a second (a repeating `cx.timer` with `notify`, or the kit's animation call if `gpui-kit.d.ts` has one) and whether the redraw stops when the pane is hidden
- [ ] `docs/herdr-facts.md` states whether a box's position, scale and opacity and a path's color alpha can change per frame
- [ ] `docs/herdr-facts.md` states which call draws a list that floats over the view below an input (anchored, deferred, popover or overlay) without moving the content after it, or that none exists
- [ ] `docs/herdr-facts.md` states how a row shows children only while hovered (`on_hover` with state, or a style on the hovered group), or that only background styles react to hover
- [ ] The scratch mod is not committed
