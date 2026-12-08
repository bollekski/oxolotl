# Verification of portable-views/100-native-map

`review-opus` reviewed the item against main at `f7e3921` (feature built on main since `af7466c`).
`npx vitest run` of `test/herdr-app/{map-view,tab,pane,host}.test.ts` and
`test/logic/runner-herdr.test.ts` passed 103 tests. The full `npm run verify` was not run.
No live app was used; live facts come from `docs/herdr-facts.md`.

## Judged points

- Criteria 1 and 2 had code-only evidence before the space fix. Since `fef501f` the pane's
  server starts sessions in the pane's space and `terminal.focus` through that server was
  measured live (`docs/herdr-facts.md`, line 206-214). Together with the agent stand-in
  measurement of "The native map" this suffices; the map's own click and keys remain unsent live
  (live check, steps 2, 3 and 5).
- `main.js` `key()` asking the shown view first is right for the requirements tree, which
  hands left and right back when the tree is not focused. The map does not, see finding 1.

## Findings

1. `src/host/herdr-app/mod/views/map.js:460`: in the content state the map takes every arrow,
   and `src/host/herdr-app/mod/main.js:141` asks the shown view first, so a keyboard user on
   Map, the first view, cannot reach any other view: the page tabs (`main.js:220`) take no
   focus, the palette offers only "oxolotl", and the view commands are reachable only through
   `herdr-app do`. This breaks "Every action works by mouse and by keyboard" of
   `.claude/rules/ui-herdr-app.md`.
2. `docs/live-check/portable-views-100-native-map.md:19`: the fixture note still tells the user
   to label the server by hand with `herdr.space`. Since `fef501f` the pane labels it
   `oxo.space`, and `herdr.space` would give the server a tab of its own
   (`docs/herdr-facts.md`, line 206).
