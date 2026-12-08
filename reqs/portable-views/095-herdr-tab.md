---
type: story
blocked_by: [portable-views/090-herdr-host]
review: required
built: d6ae85a3da595e46eb7c41b09c70cca41ce602d3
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
  - evidence: test/herdr-app/tab.test.ts openOxolotl (tab.new {space, name, mod: oxolotl, props: {space}}); mod.json palette mod.open {name: oxolotl}; live: herdr-app do mod.open opened tab "oxolotl" in space oxo-095-a, connected to its project (docs/herdr-facts.md, "oxolotl's tab"; shot 2026-12-08)
- [x] Choosing the entry again in the same space shows the open oxolotl tab and opens no second one; in another space it opens that space's own tab
  - evidence: test/herdr-app/tab.test.ts "shows the space's open oxolotl tab" and openTabOf cases; live: second mod.open in the same space selected the open tab (herdr-app ls: one oxolotl tab), in space oxo-095-b it opened that space's own tab connected to fixB
- [x] `herdr-app check` passes for the mod and `docs/herdr-facts.md` records how the open tab is found
  - evidence: herdr-app check ~/.config/herdr-app/mods/oxolotl: check passed (app 0.1.20, after oxo init); docs/herdr-facts.md "oxolotl's tab" records finding the tab through panes() mod/tab and spaces() tab ids
- [x] Each view of stories 100 to 130 (map, requirements, runs, pipelines, settings, start dialog) has its own module in the mod, reached from the view switch and showing its loading and error state through the shared module; `docs/herdr-facts.md` records which gpui-kit elements serve text input, selects and scrolling and whether the mod can load oxolotl's view models
  - evidence: src/host/herdr-app/mod/views/{map,list,runs,settings,pipelines,start}.js registered in views/index.js and views.js (test/herdr-app/pane.test.ts "the pane's views"), states through ui.js stateOf and load.js (test/herdr-app/tab.test.ts Loading); docs/herdr-facts.md "What the views can build on" records Input/Textarea, Select+Popup, overflow_y_scrollbar/ScrollHandle/virtual lists and that bundled view models load (bridge/, test/herdr-app/pane.test.ts installMod)
- [x] `docs/live-check/portable-views-095-herdr-tab.md` lists the click steps for opening, reopening and a second space
  - evidence: docs/live-check/portable-views-095-herdr-tab.md steps 2 (opening), 4 (reopening), 5 (second space)
