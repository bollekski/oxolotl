---
type: story
blocked_by: [portable-views/080-local-server, exchangeable-runner/010-spike-facts]
review: required
built: 661560f733925a9b0947e42710ce57c5292ef504
changes: 661560f review-codex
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
  - evidence: test/cli/herdr-pane.test.ts verifies installation, the oxolotl palette entry and invocation of the app check. herdr-app check 0.1.20 passed on a fresh isolated copy of the mod.
- [x] The palette entry opens a pane that starts or finds `oxo ui` of the space's project and shows loading, error (with the next step) and connected states
  - evidence: test/herdr-app/pane.test.ts verifies finding or launching the server for the Git root of the pane space. mod/main.js renders loading, error with a next step and retry, and connected states. test/cli/herdr-pane.test.ts verifies project isolation. The palette opening is covered by the recorded desktop check.
- [x] The pane switches between the views in the order of the HTML editor; texts come from oxolotl's text modules in the app's language, English otherwise
  - evidence: test/herdr-app/pane.test.ts compares view order to the HTML editor, checks keyboard stepping and verifies German and English fallback using the shared text modules. mod/main.js uses the shared view definitions for its tabs.
- [x] `herdr` appears only where `AGENTS.md` allows a brand: in Host (the adapter `src/host/herdr-app/` and the mod), in implementation folders `<name>.herdr/` such as `src/logic/runner.herdr/`, and in their docs (`docs/herdr-facts.md`, `docs/components.md`); `test/architecture/neutrality.test.ts` passes
  - evidence: test/architecture/neutrality.test.ts passed. The pane binding and mod live under src/host/herdr-app/, the session observation and the decoder of herdr-core's status under src/logic/runner.herdr/, the adapter facts in docs/herdr-facts.md; the facade, logic contracts and models stay product-neutral.
- [x] `docs/live-check/portable-views-090-herdr-host.md` lists the click steps
  - evidence: docs/live-check/portable-views-090-herdr-host.md lists installation, palette and view clicks, connection states, server reuse, locale, themes, width, the HTTP checks, the isolated core restart and cleanup.
