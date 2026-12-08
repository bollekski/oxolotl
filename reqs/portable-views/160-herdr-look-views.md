---
type: story
blocked_by: [portable-views/150-herdr-look-kit]
---
# The herdr app mod's list, runs, pipelines, settings and start views use the kit

## Goal
Every view of the oxolotl pane besides the map follows its draft's structure and the gpui-kit
guide's look, drawn only from the kit of story 150.

## Context
- Rule and guide: `.claude/rules/ui-herdr-app.md`, `docs/herdr-ui-guide.md`. Structure, states
  and texts come from the HTML view of the same name under `src/host/plugin-ui/`.
- Today (shot 2026-12-08): content left-aligned over the whole width with nothing on the right;
  flat lists without icons or lanes; forms in a box inside the padded pane.
- Target look (user, 2026-12-08): the pane comes close to oxolotl's panel in Orca. Shots of that
  panel, dark theme: `docs/designs/portable-views/orca-reference/list-tree.png`. Where these shots and `docs/herdr-ui-guide.md` differ, the shots
  win; the guide still gives the scales.
- What the list shot shows and the mod lacks (herdr shot 2026-12-08): one toolbar row with the
  Tree/Todos/Debts segments, an inline search field, the filter chips, the findings count and the
  primary New at the trailing edge; one-line rows of 40 px with fold arrow, type icon, state icon,
  title in semibold for features and epics, done count, and wait reason or state word right-aligned;
  row actions (Move, Delete) as quiet text at the trailing edge of the selected row only; the tree
  in one framed region. Today every action is a bordered button, rows take three lines, and
  nothing sits at the trailing edge.
- Lists keep icon, title, meta and state badge in fixed lanes (`docs/herdr-ui-guide.md`,
  "Hierarchy and layout"). Settings use the draft's side navigation with icons and a centered
  column of the draft's width. The start view and the capture form are decision areas with one
  primary button.
- Design: `docs/designs/release-1/087-project-stages/030-settings-tab/` (`prototype.html`,
  `prototype.css`, `prototype.js`, `board.html`); `docs/designs/release-1/030-map/060-run-start/`
  (`Start-dialog.html`, `board.html`); `docs/designs/release-1/030-map/010-editor-list/`
  (`List.dc.html`, `List-narrow.dc.html`, `State-empty.dc.html`, `State-error-de.dc.html`,
  `State-loading.dc.html`).

## Acceptance criteria
- [ ] The list, runs, pipelines, settings and start views and their forms import their blocks from `ui.js` and pass the architecture test of story 150
- [ ] Each of these views matches the structure of its draft named in the context, or of its HTML view where no draft exists
- [ ] A shot of the list of oxolotl's own work store next to `list-tree.png` at the same width shows the same toolbar row, row height, icons, lanes and trailing texts
- [ ] Clicking every clickable element of each view once (row, fold, chip, segment, each action) leaves no render error in the pane; the click steps name them
- [ ] Shots of each view in its four states, dark and light, at 320 px and at full width, pass the review checklist of `docs/herdr-ui-guide.md`; the click steps lie in `docs/live-check/portable-views-160-herdr-look-views.md`
- [ ] `herdr-app check` on the mod and `npm run verify` pass
