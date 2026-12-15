---
paths:
  - "src/host/plugin-ui/**"
---

# Plugin UI

Applies to every panel, custom editor and status-bar item of oxolotl. UI you build or change
follows every rule below.
## Draft

The story names its draft in its `Design:` line: files under `docs/designs/<story-id>/`, or
"deliberately without design". Read the draft before you build. The draft fixes structure, states
and texts; the look comes from Orca's components. When the draft is missing, tell the user and
stop (`.claude/rules/ui-drafts.md`).

## Texts

- Every visible text, `label`, `tooltip` and `aria-label` included, lives in the text modules
  `src/host/plugin-ui/texts/en.ts` and `de.ts`. English is the source. Type `de.ts` with the
  keys of `en.ts`, so `npm run verify` fails on a missing key. The panel picks the language from
  `env.locale`.
- Texts use the user's terms from `docs/domain-model.md`. The same thing has the same name
  everywhere.

## States

- Every view visibly distinguishes four states: loading, empty, error, content. Make each state
  reachable for the live check: a panel gives it a scenario in its `<entry>.check.ts`; a custom
  editor has no scenarios (`docs/orca-facts.md`), so it gets a marker file per state on a fixture
  project. Put the marker in the fixture's root folder: Orca opens the folder that holds the file
  as the workspace.
- The empty state says why nothing is there, what will appear, and offers the action that fills
  it.
- An error message says in plain words what went wrong, the cause as far as known, and the next
  step. It appears where the error happened; inputs are kept.
- A running action shows its state until it is done or failed. An action with consequences can
  be canceled; deleting asks for confirmation or offers undo.

## Theme and layout

- A components panel colors only through `tone`, `background` and `border`; `accent` is the one
  accent and marks selection and the main action. An HTML panel takes every color from
  `var(--oxo-*)`, with `--oxo-primary` as the accent; `src/host/plugin-ui/binding/theme.ts` maps
  each token to the host's variable.
- State shows as text or icon; color only reinforces it. Every icon without an unambiguous
  meaning carries a label (`IconButton` `label`, `aria-label` or `title` in HTML).
- The first view shows the frequent actions; rare ones sit behind expand, at most two levels deep.
- The view works at 320 CSS pixels width and then scrolls vertically only.

## Keyboard (WCAG 2.2 AA)

- In a components panel, operate through Orca's controls (`Button`, `IconButton`, `Tree`,
  `Table`, `Input`, ...): they bring focus and keys. Give each its `label`.
- In an HTML panel, operable means a `button` or an `a`; any other element gets a role,
  `tabindex` and an Enter/Space handler. Focus shows a ring via `:focus-visible` with
  `--oxo-ring`. Tab order follows the visual order; Tab and Esc lead out of every dialog and
  overlay. Every click target is at least 24 x 24 CSS pixels or has 24 px spacing to its
  neighbor.

## Live check

Orca runs the development plugin from `deploy/` of the main checkout, with the editor bundled
into `build/editor.ts`. Run `npm run deploy` there before you report done, so the user's live
check shows your change. The user accepts the UI by hand; an agent checks it mechanically.

Before you report done, run `npm run verify` and write the click steps for the user to
`docs/live-check/<slug>.md`: the story id with `-` for `/` as slug, the branch name for work
without a story. Each step names the marker file to open (`orca plugin open <plugin-key> --editor
<file>`), the state it shows and what to look at in each language and theme. Report done without
waiting for the user and name the file in your final message.

The user checks every file under `docs/live-check/` in one go, typically when a coordinator's
run has ended. A coordinator lists them all in its final report. A file the user accepts is
deleted; what he finds becomes a fix of the deviation from the draft or from this rule.
Screenshots (`orca plugin shot`) stay out of the check.
