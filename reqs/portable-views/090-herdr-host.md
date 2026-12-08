---
type: story
blocked_by: [portable-views/080-local-server, exchangeable-runner/010-spike-facts]
review: required
built: 7d728bbddf25b2cd98ed38c2b481d0e02f9d7c21
changes: 7d728bbddf25b2cd98ed38c2b481d0e02f9d7c21 review-codex
---
# The herdr app shows an oxolotl pane that reaches the facade

## Goal
A user of the herdr app opens oxolotl as a pane beside their terminals. The pane is connected to
the project's `oxo ui` and switches between oxolotl's views, which stories 100 to 130 fill.

## Context
- Measured facts: `exchangeable-runner/010`. Facade over HTTP of `oxo ui`:
  story 080 and the feature spec's decisions of 2026-12-07.
- herdr implementations of workspaces, session observation and navigation; status stays
  missing. The mod's source lives in `src/host/herdr-app/mod/`, next to the Host binding in
  `src/host/herdr-app/` (`.claude/rules/ui-herdr-app.md`); `oxo init` installs it
  under the app's `mods/` folder.
- Design: the HTML editor's navigation between views is authoritative for structure, states and
  texts; the look comes from the herdr app's theme and shipped mods (feature spec).

## Acceptance criteria
- [x] `oxo init` in a terminal of the herdr app installs the mod and a palette entry "oxolotl"; `herdr-app check` passes for the mod
  - evidence: The installation test in test/herdr-app/pane.test.ts and test/cli/herdr-pane.test.ts passed in npm run verify. The oxo init path writes mod.json with the oxolotl palette entry and invokes herdr-app check. The recorded live check passed with app 0.1.20.
- [x] The palette entry opens a pane that starts or finds `oxo ui` of the space's project and shows loading, error (with the next step) and connected states
  - evidence: test/cli/herdr-pane.test.ts "serves its own project, not the one of the space in front, and refuses the other" and test/herdr-app/host.test.ts passed (missing folder of another space, agents from one hc get record, changes after a core restart). Live in herdr-app 0.1.20 on 2026-12-08: with another project's space in front, project.focused named the server's project, work.list with project null matched the explicit project, the other project got 400, and a moved folder of the other space left both requests working. A core restart under HC_SESSION=oxocheck reported agent-state.changed for a state changed in the gap; the previous build reported nothing.
- [x] The pane switches between the views in the order of the HTML editor; texts come from oxolotl's text modules in the app's language, English otherwise
  - evidence: test/herdr-app/pane.test.ts matched the HTML editor order, generated English and German strings, and verified English fallback. The mod uses that order for keyboard traversal and the selected heading updates with mouse and keyboard.
- [x] `herdr` appears only in the Host adapter, the mod and `docs/herdr-facts.md`; `test/architecture/neutrality.test.ts` passes
  - evidence: test/architecture/neutrality.test.ts passed in npm run verify. The Herdr binding, the mod and the fake herdr-app CLI are under Host and test; the facade and contracts keep product-neutral interfaces. The adapter facts are in docs/herdr-facts.md.
- [x] `docs/live-check/portable-views-090-herdr-host.md` lists the click steps
  - evidence: docs/live-check/portable-views-090-herdr-host.md gives the fixture, palette and view clicks, connection states, server reuse, locale, themes, width, host facade checks, the project boundary with two open projects (step 10), the core restart with an own HC_SESSION (step 11), and cleanup.
