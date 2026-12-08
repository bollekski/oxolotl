# Verification of portable-views/095-herdr-tab

`review-opus` reviewed the item against main at `f7e3921` (feature built on main since `af7466c`).
`npx vitest run` of `test/herdr-app/{map-view,tab,pane,host}.test.ts` and
`test/logic/runner-herdr.test.ts` passed 103 tests. The full `npm run verify` was not run.
No live app was used; live facts come from `docs/herdr-facts.md`.

## Criteria

- Criterion 5 is unmet: `docs/live-check/portable-views-095-herdr-tab.md` was never committed
  (`git log --all` is empty for the path, the build commit `d6ae85a` lacks it too). The
  recorded evidence names steps 2, 4 and 5 of a file that does not exist.

## Findings

None outside the criteria. The code of `mod/opening.js` and the tab parts of `mod/main.js`
follow `.claude/rules/ui-herdr-app.md`, the clean-code and fail-loud rules.
