---
type: story
blocked_by: [portable-views/090-herdr-host]
review: required
built: d6ae85a3da595e46eb7c41b09c70cca41ce602d3
changes: f7e3921 review-opus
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
  - evidence: test/herdr-app/tab.test.ts openOxolotl (npx vitest run of map-view, tab, pane, host and runner-herdr tests at f7e3921: 103 passed); mod/opening.js:22-33 tab.new {space, name, mod, props: {space}}; mod.json palette mod.open {name: oxolotl}; builder's live record in docs/herdr-facts.md "oxolotl's tab"
- [x] Choosing the entry again in the same space shows the open oxolotl tab and opens no second one; in another space it opens that space's own tab
  - evidence: test/herdr-app/tab.test.ts "shows the space's open oxolotl tab" and openTabOf cases (passed at f7e3921); mod/opening.js:10-16 looks only in the tabs of the given space
- [x] `herdr-app check` passes for the mod and `docs/herdr-facts.md` records how the open tab is found
  - evidence: builder's herdr-app check (app 0.1.20, passed); docs/herdr-facts.md "oxolotl's tab" (line 231) records finding the tab through panes() mod/tab and spaces() tab ids
- [x] Each view of stories 100 to 130 (map, requirements, runs, pipelines, settings, start dialog) has its own module in the mod, reached from the view switch and showing its loading and error state through the shared module; `docs/herdr-facts.md` records which gpui-kit elements serve text input, selects and scrolling and whether the mod can load oxolotl's view models
  - evidence: mod/views/index.js maps map, list, runs, settings, pipelines and start to their own modules, reached through main.js pick(); states through load.js Loading and ui.js; docs/herdr-facts.md "What the views can build on" (line 257); test/herdr-app/pane.test.ts "the pane's views" passed
- [ ] `docs/live-check/portable-views-095-herdr-tab.md` lists the click steps for opening, reopening and a second space
  - unmet: docs/live-check/portable-views-095-herdr-tab.md exists in no commit (git log --all is empty for the path, also not in d6ae85a); no other file under docs/live-check/ lists opening, reopening and a second space
