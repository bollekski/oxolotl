---
type: story
blocked_by: [portable-views/090-herdr-host]
review: required
built: 4ca1b0f4c94df6009890e9932bfd040c71d328df
verified: eb07e00 review-sonnet
---
# The herdr app opens oxolotl as a tab of its own

## Goal
A user of the herdr app opens oxolotl from the palette as a tab of the space, with the whole
width and height of the window for its views. Opening it again shows the tab that is already
open instead of a second one.

## Context
- Decision of the user, 2026-12-08: a pane beside the terminals is too small for oxolotl's views;
  a tab gives the room, as oxolotl's editor in Orca does.
- Pane, connection to the facade and view switch: story 090. The mod stays the same; only the way
  it opens changes. The tab's only pane is the mod, so "the oxolotl pane" of stories 100 to 140
  is that pane.
- Facts: the app's `tab.new` takes `{space?, mod, props?, focus?}` and opens a tab whose only
  pane is the mod; `tab.select {id}` shows a tab (`docs/herdr-facts.md`, "Mods as UI host").
  How the palette entry finds an open oxolotl tab of its space is not measured yet.
- Stories 100 to 130 build their views in parallel. This story gives each of them a module of its
  own in the mod, so they change disjoint files: a shared module for the four states, lists and
  form controls, and a client for the facade's requests and events (cut change of 2026-12-08).
- Design: story 090's pane; deliberately without a design of its own.

## Acceptance criteria
- [x] The palette entry "oxolotl" opens a tab in the shown space whose only pane is oxolotl's mod, connected to the space's project as in story 090
  - evidence: Re-checked by review-sonnet at eb07e00. test/herdr-app/tab.test.ts and pane.test.ts pass; mod/opening.js opens tab.new with the mod; live record of the builder in docs/herdr-facts.md "oxolotl's tab".
- [x] Choosing the entry again in the same space shows the open oxolotl tab and opens no second one; in another space it opens that space's own tab
  - evidence: Re-checked by review-sonnet at eb07e00. test/herdr-app/tab.test.ts passes (shows the open tab, one tab per space); mod/opening.js unchanged by the fix.
- [x] `herdr-app check` passes for the mod and `docs/herdr-facts.md` records how the open tab is found
  - evidence: Re-checked by review-sonnet at eb07e00. herdr-app check passed on the mod assembled from src/host/herdr-app/mod with build/herdr-mod; docs/herdr-facts.md "oxolotl's tab" records how the tab is found.
- [x] Each view of stories 100 to 130 (map, requirements, runs, pipelines, settings, start dialog) has its own module in the mod, reached from the view switch and showing its loading and error state through the shared module; `docs/herdr-facts.md` records which gpui-kit elements serve text input, selects and scrolling and whether the mod can load oxolotl's view models
  - evidence: Re-checked by review-sonnet at eb07e00. views/index.js gives each view its own module; main.js pick() reaches them; states through load.js and ui.js; docs/herdr-facts.md "What the views can build on"; pane.test.ts passes.
- [x] `docs/live-check/portable-views-095-herdr-tab.md` lists the click steps for opening, reopening and a second space
  - evidence: Re-checked by review-sonnet at eb07e00. docs/live-check/portable-views-095-herdr-tab.md exists: steps 1 (open), 2 (reopen), 3 (second space). Not run live.
