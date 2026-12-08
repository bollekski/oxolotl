---
type: story
blocked_by: [portable-views/090-herdr-host, portable-views/100-native-map, portable-views/110-native-requirements, portable-views/120-native-runs, portable-views/130-native-forms, exchangeable-runner/080-runner-herdr]
review: required
built: 4882efd6edb243e55db0d36e4ac1ac7ffd96807d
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
  - evidence: RECIPE.md and preview.png in the gallery folder (repository root, docs/herdr-facts.md "Publishing a mod"), test/herdr-app/gallery.test.ts; preview.png is a herdr-app shot of the native map (app 0.1.21), cropped to the map
- [x] Following the recipe in a herdr app terminal of a project without oxolotl ends with the oxolotl pane connected to that project, and `herdr-app check` passes for the mod
  - evidence: live in a second app instance (app 0.1.21, hc 0.1.23, 2026-12-08), fresh Git repository: npm install -g <tarball of this build> in place of the unreleased version, oxo init, herdr-app check "check passed", mod.open opened the tab "Connected to oxo ui · <that project>" (docs/live-check/portable-views-140-mod-gallery.md, "Seen by the builder")
- [x] The README lists the herdr app under "Supported hosts" and has an install section for it next to Orca's, without ranking or comparing them
  - evidence: README.md "Supported hosts" lists Orca and the herdr app side by side; section "herdr app" under "Install" next to "Orca"
- [ ] After the user set the topic `herdr-mod`, `herdr.dev/mods/<owner>/oxolotl` shows the mod with its preview
  - unmet: the user publishes the listing: merge and push to main, release oxolotl with the herdr pane to npm, then gh repo edit bollekski/oxolotl --add-topic herdr-mod (docs/live-check/portable-views-140-mod-gallery.md)
