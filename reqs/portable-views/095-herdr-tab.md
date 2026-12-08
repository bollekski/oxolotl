---
type: story
blocked_by: [portable-views/090-herdr-host]
review: required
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
- Design: story 090's pane; deliberately without a design of its own.

## Acceptance criteria
- [ ] The palette entry "oxolotl" opens a tab in the shown space whose only pane is oxolotl's mod, connected to the space's project as in story 090
- [ ] Choosing the entry again in the same space shows the open oxolotl tab and opens no second one; in another space it opens that space's own tab
- [ ] `herdr-app check` passes for the mod and `docs/herdr-facts.md` records how the open tab is found
- [ ] `docs/live-check/portable-views-095-herdr-tab.md` lists the click steps for opening, reopening and a second space
