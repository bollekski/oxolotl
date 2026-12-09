---
paths:
  - "src/host/herdr-app/mod/**"
---

# Native views in the herdr app

Applies to oxolotl's herdr app mod: the native counterpart of each HTML view under
`src/host/plugin-ui/` (feature `portable-views`) but the map. The map stays in Orca: herdr
draws neither HTML nor transforms, and the mod's script has a time limit per render.

## Source of each view

- Structure, states and texts come from the HTML view of the same name under
  `src/host/plugin-ui/` and from the drafts it was built from under `docs/designs/` (the app
  shell: `docs/designs/app-shell/`). Read both before you build.
- The look is the look of oxolotl's panel in Orca: the view's drafts under `docs/designs/` and
  the shots of that panel in `docs/designs/portable-views/orca-reference/`. Match their icons,
  lanes, type hierarchy and density.
- `docs/herdr-ui-guide.md` maps that look to herdr: scales, `theme()` roles and controls. Read
  it before you draw or restyle a view. Where it and the drafts differ, the drafts win.
- The types of `gpui-kit.d.ts` and `herdr.d.ts` of the installed app are the API; `docs/herdr-facts.md`
  holds what was measured.

## Look

- Draw every view from the building blocks of `ui.js` (head, section, row, badge, button, field,
  icon). When a view needs a block that is missing, add it to `ui.js`.
- Every length, type size and radius is a named constant of `ui.js` on the scales of
  `docs/herdr-ui-guide.md`: spacing 2, 4, 8, 12, 16, 24, 32; type 12, 14, 16 in two weights.
  Run `npm exec -- vitest run test/architecture/herdr-look.test.ts` to check view lengths.
- Take every color from herdr's `theme()` by role. `accent` marks selection and focus; `solid`
  is the one primary button of a decision area; `working`, `blocked`, `done` and `idle` mark
  only those states, next to an icon or a word.
- Icons are Lucide SVGs in the mod folder, drawn with `svg()` and tinted from `theme()`.

## Behavior

Before you build a view, name the kit call that carries each response of its HTML view: motion
with `.transition`, `.loop`, `.frames` or `.spin`; a list over the view with `Popup`; hover
with `.hover` or `.on_hover` (`docs/herdr-facts.md`, "Motion, floating lists and hover").
Where no call carries a response, show the user what the HTML view does and propose a form the
kit draws itself or leaving it out; build it after the decision. Timers fetch data;
`npm exec -- vitest run test/architecture/herdr-motion.test.ts` checks their intervals.

## Data

The mod reaches oxolotl through the UI facade served by `oxo ui` and through the `oxo` CLI. A
view sends the same requests and handles the same events as its HTML view.

## Texts and states

Follow the sections "Texts" and "States" of `.claude/rules/ui.md` with two differences: the mod
takes the language the herdr host binding reports instead of `env.locale`, and it makes each of
the four states reachable through a fixture project that `docs/live-check/` names, in place of
Orca's marker files.

## Operation

- Every action works by mouse and by keyboard: give each clickable element an `.id()` and a mod
  command reachable from a key or the palette.
- Every icon (`svg()`, `image()`) without an unambiguous meaning carries a visible label or
  tooltip.
- The view works in a pane 320 px wide and then scrolls vertically only.

## Done

The user accepts the UI by hand; an agent checks it mechanically. `herdr-app check` on the mod
passes and `npm run verify` passes. Then write the click steps for the user to
`docs/live-check/<story-id with - for />.md`: which pane to open, the state it shows, every
element to click, the draft or Orca shot to compare against and what to look at in German and
English, in a light and a dark theme, at 320 px and at full width, with the review checklist of
`docs/herdr-ui-guide.md`. Tick a story's criteria on shots and clicks with the live-check file
as evidence.
