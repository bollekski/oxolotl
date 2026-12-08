# Verification of portable-views/130-native-forms

`review-opus` reviewed `af7466c..f7e3921` (main's HEAD) against AGENTS.md, north-star.md, the principles of .oxolotl/oxolotl.json (none set), .claude/rules/ui.md, .claude/rules/ui-herdr-app.md and the clean-code and fail-loud rules. The targeted run of test/herdr-app, test/ui-facade/compose.test.ts, test/plugin-ui/editor-head.test.ts and test/logic/runner-herdr.test.ts passed 192 tests after `npm run build:editor`. No live check was repeated; the criteria rest on the code, these tests and the builder's recorded live checks.

## Findings

1. **A started session can read as ended at once.** `src/host/ui-facade/sessions.ts:143` keys each workspace's terminal list by its path, and `src/host/herdr-app/workspaces.ts:70` gives every space inside one repository the repository root as its path. With two spaces of one project, the last listed space's terminals replace the others, and a session running in another space of that project is ended on the next sweep. The live check recorded the stand-in session as ended about 1 s after its start without naming the cause; whether it was this or the stand-in exiting was not settled. Next step: look up the session's own space (or every space of the folder) instead of one list per path, add a facade test with two spaces of one repository, and repeat the start with an agent that keeps running.
2. **The same helper in five modules.** `messageOf(error)` is defined in `src/host/herdr-app/mod/main.js:302`, `connection.js:186`, `facade.js:56`, `views/start.js:784` and `views/map.js:517`, and inlined again in `load.js`, `views/form-data.js`, `views/operator.js` and `views/pipelines.js`. The clean-code rule asks for one place from the third copy; one export from `facade.js` or `load.js` would serve every view.

## Judged points

- `pipelines.setups` answers a project without a pipeline file as empty (`src/host/ui-facade/pipelines-handlers.ts:62`): accepted. The contract states it, the HTML Settings page shows `noPipelinesNotes` with Create pipeline instead of mounting the editor (`src/host/plugin-ui/settings/page.ts:155`), and the editor's own empty branch covers a project whose last pipeline goes away. The change to Orca's page is the same empty state the native view shows; it was not seen live in Orca.

## Re-review at `eb07e00`

`review-sonnet` checked the fix diff `c95c3ca..eb07e00`. The targeted run of test/herdr-app, test/plugin-worker/{start,live-observation}.test.ts, test/logic/runner-herdr.test.ts, test/ui-facade/compose.test.ts and test/plugin-ui/editor-head.test.ts passed 219 tests. `herdr-app check` passed on the assembled pane and on `mods/oxolotl`. No live check was run.

Fixed: finding 1 (a session stays while any workspace of its folder lists its terminal, with a test) and finding 2 (`messageOf` lives in `mod/message.js` alone). Verdict: verified. A live start with an agent that keeps running was not repeated.
