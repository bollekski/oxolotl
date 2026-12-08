---
type: story
blocked_by: [portable-views/090-herdr-host, portable-views/100-native-map, portable-views/110-native-requirements, portable-views/120-native-runs, portable-views/130-native-forms, exchangeable-runner/080-runner-herdr]
review: required
built: 8cdf12863d72f0f59e2b92127ac0a83bde7c8467
verified: eb07e00 review-sonnet
---
# The herdr app's mod gallery lists oxolotl

## Goal
A user of the herdr app finds oxolotl at `herdr.dev/mods/<owner>/oxolotl`, tells their agent to
add it, and ends with the oxolotl pane of story 090 connected to their project.

## Context
- How the gallery lists a mod and how an agent adds one: `docs/herdr-facts.md`, section
  "Publishing a mod". There is no submission and no review.
- The mod's source lies in `src/host/herdr-app/mod/` (story 090), and `oxo init` installs it.
  The gallery needs a folder whose name is the mod's name; whether it finds a nested folder is
  not known. Measure it first and move or name the folder so the gallery finds `oxolotl`.
- The pane needs the `oxo` CLI, which needs Node on the login `PATH` (`docs/herdr-facts.md`).
  The `RECIPE.md` leads the agent to the one install path of the README instead of a second
  one (axolotl principle in `north-star.md`).
- The README lists the supported hosts side by side without ranking them (`AGENTS.md`, "Host
  listings").
- Setting the repository topic is the user's step: it publishes the listing.
- Design: deliberately without design (gallery page and recipe; the pane's design is story 090's).

## Acceptance criteria
- [x] The mod folder carries a `RECIPE.md` in the gallery's order and a `preview.png` of the map shot with `herdr-app shot`
  - evidence: Re-checked by review-sonnet at eb07e00. RECIPE.md and preview.png at the repository root with mods/oxolotl/; test/herdr-app/gallery.test.ts passes (recipe order, setup note in English and German).
- [x] Following the recipe in a herdr app terminal of a project without oxolotl ends with the oxolotl pane connected to that project, and `herdr-app check` passes for the mod
  - evidence: Re-checked by review-sonnet at eb07e00. herdr-app check passed on mods/oxolotl and on the assembled pane; builder's live run of the recipe with the build's tarball (docs/live-check/portable-views-140-mod-gallery.md). The released npm package was not used.
- [x] The README lists the herdr app under "Supported hosts" and has an install section for it next to Orca's, without ranking or comparing them
  - evidence: Re-checked by review-sonnet at eb07e00. README.md lists the herdr app under "Supported hosts" with its install section next to Orca's, without ranking.
- [ ] After the user set the topic `herdr-mod`, `herdr.dev/mods/<owner>/oxolotl` shows the mod with its preview
  - unmet: The user's step: release oxolotl with the herdr pane to npm, push main and set the topic herdr-mod; then herdr.dev/mods/<owner>/oxolotl can be checked.
