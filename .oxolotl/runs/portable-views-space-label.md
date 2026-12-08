# Review of fef501f: one oxo ui per space, labelled oxo.space

`review-opus` reviewed `fef501f` ("Start what the herdr pane's server launches in the pane's
space") at main `f7e3921`. It has no work item of its own. `test/herdr-app/pane.test.ts` and
`test/logic/runner-herdr.test.ts` passed (part of a 103-test targeted run). No live app was used.

## Findings

1. `src/host/herdr-app/mod/connection.js:76`: the pane starts one `oxo ui` per space and
   nothing ends it when the space closes (`docs/herdr-facts.md`, line 212, measured). Space ids
   are not reused, so every closed space leaves a hidden server with an open loopback port and a
   valid token until `hc kill` or a core restart; with one server per space instead of per
   project these now pile up in daily use, and nothing tells the user.
2. `src/host/herdr-app/mod/connection.js:71`: the lookup needs both `oxo.ui` and `oxo.space`,
   so a server started before this commit, labelled only `oxo.ui`, is never found again and runs
   on beside the new one until `hc kill`; neither the pane nor `oxo init` ends or names it.
3. `src/host/herdr-app/mod/connection.js:18` and `src/logic/runner.herdr/sessions.ts:26`: the
   label `oxo.space` is written twice and the tests use their own literals, so renaming one side
   passes every test while sessions silently lose their space again. One place, or a test that
   ties both, would keep it one piece of knowledge.
4. `docs/live-check/portable-views-110-native-requirements.md:55` (and
   `docs/live-check/portable-views-100-native-map.md:19`): the commit removed the stale
   `herdr.space` note from the Runs live check only; these two still tell the user to label the
   server by hand.

## Re-review at `eb07e00`

`review-sonnet` checked the fix diff `c95c3ca..eb07e00`.

1. Fixed: the pane ends its server in `close()` (`src/host/herdr-app/mod/main.js`). The app's cleanup call is read from its `AGENTS.md`, not measured; step 4 of the 095 live check covers it. Sessions and coordinators start with `--no-parent`, so ending the server leaves them running.
2. Accepted: servers labelled only `oxo.ui` run until `hc kill`.
3. Fixed: `test/logic/runner-herdr.test.ts` takes the mod's `spaceLabel`.
4. Fixed: both live checks dropped the `herdr.space` note.
