# The look of the herdr app mod

How the herdr app mod draws the look of the drafts that `.claude/rules/ui-herdr-app.md` names as its
target; where this file and a draft differ, the draft wins. Condensed from the gpui-kit design
guide (https://gpui-kit.com/docs/design-guides, v0.12.0, read on 2026-12-08) and mapped to what a
herdr mod can call. The guide is the source; this file holds only what applies to oxolotl's mod.
The guide's tail (overlays, motion, copy) was read only as a summary.

## The API behind it

- A mod draws with `gpui-kit` (GPUI, the native UI of the Zed editor) through `gpui-base`: its
  components (`Button`, `Tabs`, `Table`, `Accordion`, `Collapsible`, `Popover`, `HoverCard`,
  `Select`, `Switch`, `Checkbox`, `Progress`, `Scrollbar`, virtual lists) bring behaviour and
  no styling. The styled layer `gpui-component` is not available to mods, so the look is ours.
- Colors come from herdr's `theme()` by role. Lengths are plain numbers in logical pixels; the app
  scales them with its zoom.
- herdr's own mods draw their icons from the Lucide family (https://lucide.dev) as SVG files with
  `svg(path).size(n).text_color(color)`, which tints them in the theme.

## Scales

Every length comes from one scale, named once in `src/host/herdr-app/mod/ui.js`.

| Spacing | px | Between |
| --- | --- | --- |
| xxs | 2 | optical correction (icon baseline) |
| xs | 4 | parts of one control: icon and label, title and description |
| sm | 8 | closely related controls: buttons of one group |
| md | 12 | items of one content group, compact form rows |
| lg | 16 | groups of a section; pane padding |
| xl | 24 | sections |
| xxl | 32 | region boundary, empty-state breathing room |

- Type: three sizes, 12 (meta, captions), 14 (body), 16 (titles), and 24 (display) for the
  title of a view's title block, as oxolotl's map in Orca draws it; two weights, regular and
  semibold. Monospace only for ids, paths and aligned numbers.
- Control frames: 24 px (compact) or 32 px (default). List and table rows: 26 to 32 px, padded 4
  vertical and 8 to 12 horizontal.
- Radius: tiers sm, md, lg. A nested surface takes `outer radius − gap`. Full radius only for
  dots and pills.

## Hierarchy and layout

- Before drawing a view, name its primary task, the object it shows, the always-available actions
  and the keyboard path. The primary task gets the most weight and the first place.
- Build hierarchy with size, weight and spacing before color or boxes. One focal point per
  surface. A region needs a background, a hairline and spacing; a card inside a card is a defect.
- Gaps grow with distance: title to description is smaller than description to the next section.
  Equal gaps mean equal relationships.
- A component owns its padding; the gap between components belongs to the parent. A box inside a
  padded pane adds no second full inset.
- Siblings share one leading edge. Rows keep icon, label, meta, badge and trailing action in fixed
  lanes, so a missing icon or badge shifts nothing. Right-align comparable numbers.
- Indent only for real hierarchy (a tree level), and return to the parent edge after it.
- Every region has a minimum, a default and a rule for surplus width. A prose or form column keeps
  the maximum width of its draft and centers; lists, tables and the map take the surplus.
- Only the region that overflows scrolls.

## Color

| Use | herdr `theme()` role |
| --- | --- |
| text, secondary text, disabled | `foreground`, `muted`, `dim` |
| pane, raised surface, popup | `background` / `surface`, `raised`, `popover` |
| hover, selected row | `hover`, `selected` |
| hairline, input frame | `border`, `input` |
| selection and focus emphasis | `accent` |
| the primary button | `solid`, `solid_foreground` |
| agent and item states | `working`, `blocked`, `done`, `idle`, `unknown` |

- A state color marks only that state, always next to an icon or a word.
- Badges stay neutral (`muted` text on `raised`); a state badge takes its state color as text on
  that color at low alpha, as herdr's agents list does. A row of multicolored badges means a
  missing grouping.
- Raw hex appears only in data whose color is the data.

## Controls

- Button variants: primary (`solid`) only for the one commit of a decision area (Create, Start
  run); default for ordinary actions; ghost for quiet toolbar and row actions; icon-only for a
  well-known symbol, with a tooltip.
- Cursor: arrow on buttons, tabs and rows; pointing hand only on links to a web address.
- Selection uses the item's own surface (`selected` fill, stronger text), not a leading bar.
- A segmented choice is one silhouette with a persistent selected segment.
- Hover is a subtle extra, never the only path to an action: an action shown on hover is also
  reachable by key or menu.
- One icon family: Lucide. An icon supplements a label; filled or colored icons signal state.

## States

- Rest, hover, pressed, focus-visible, selected, disabled, loading and error each look different.
- A running action keeps its context, blocks a second submit and shows its result next to the
  object it changed.
- Labels name action and object in sentence case without a final period; "…" marks an action that
  asks for more input.

## Review checklist

The user goes through this list in the live check, in a dark and a light theme, at 320 px and
at full width:

1. With accent and color ignored, primary task, selection and next action are still obvious.
2. Every length, size and radius is one of the scales above.
3. Leading edges and row lanes line up; nothing jumps when an optional part is missing.
4. One primary button per decision area; every state shows as text or icon.
5. The structure matches the view's draft; the view could do with less.
