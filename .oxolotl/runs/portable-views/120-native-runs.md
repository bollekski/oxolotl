# Verification of portable-views/120-native-runs

`review-opus` reviewed `af7466c..f7e3921` (main's HEAD) against AGENTS.md, north-star.md, the principles of .oxolotl/oxolotl.json (none set), .claude/rules/ui.md, .claude/rules/ui-herdr-app.md and the clean-code and fail-loud rules. The targeted run of test/herdr-app, test/ui-facade/compose.test.ts, test/plugin-ui/editor-head.test.ts and test/logic/runner-herdr.test.ts passed 192 tests after `npm run build:editor`. No live check was repeated; the criteria rest on the code, these tests and the builder's recorded live checks.

## Findings

None.

## Judged points

- Criterion 1 cut to HTML parity without a report (cut change 2026-12-08): accepted. The HTML runs view shows no report, so parity is the criterion as cut; `oxo show` keeps the report.
