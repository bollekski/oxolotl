---
paths:
  - "src/host/herdr-app/mod/**"
---
<!-- rules-ok: leer — the mod folder is created by story portable-views/090 -->

# Native views in the herdr app

Applies to oxolotl's herdr app mod: the native counterpart of each HTML view under
`src/host/plugin-ui/` (feature `portable-views`).

## Source of each view

- Structure, states and texts come from the HTML view of the same name under
  `src/host/plugin-ui/`. Read it before you build; it replaces a draft.
- The look comes from the herdr app: take every color from `theme()` by name, with `accent` as
  the one accent for selection and the main action. Model sidebars, lists and pane headers on the
  app's shipped mods (`sheet-side`, `sheet-tabs`, `sheet-pane` under `~/.config/herdr-app/`).
- The types of `gpui-kit.d.ts` and `herdr.d.ts` of the installed app are the API; `docs/herdr-facts.md`
  holds what was measured.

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

`herdr-app check` on the mod passes and `npm run verify` passes. Shoot the window with
`herdr-app shot` to check your work, then write the click steps for the user to
`docs/live-check/<story-id with - for />.md`: which pane to open, the state it shows and what
to look at in German and English and in a light and a dark theme.
