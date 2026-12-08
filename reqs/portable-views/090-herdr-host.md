---
type: story
blocked_by: [portable-views/080-local-server, exchangeable-runner/010-spike-facts]
review: required
built: 5566c40726cdf86ee4d9bd14f34a3da907454c5f
verified: 5566c40 review-codex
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
  - evidence: Retained from the review of 661560f. test/cli/herdr-pane.test.ts covers installation, the palette entry and invocation of the app check. herdr-app check 0.1.20 passed on an isolated copy of the mod.
- [x] The palette entry opens a pane that starts or finds `oxo ui` of the space's project and shows loading, error (with the next step) and connected states
  - evidence: Retained from the review of 661560f. test/herdr-app/pane.test.ts covers finding or launching oxo ui for the space project, and test/cli/herdr-pane.test.ts covers project isolation. The recorded desktop check covers opening the pane. mod/main.js renders loading, actionable error and connected states.
- [x] The pane switches between the views in the order of the HTML editor; texts come from oxolotl's text modules in the app's language, English otherwise
  - evidence: Retained from the review of 661560f. test/herdr-app/pane.test.ts compares the view order with the HTML editor and checks keyboard stepping, German texts and English fallback using the shared text modules.
- [x] `herdr` appears only where `AGENTS.md` allows a brand: in Host (the adapter `src/host/herdr-app/` and the mod), in implementation folders `<name>.herdr/` such as `src/logic/runner.herdr/`, and in their docs (`docs/herdr-facts.md`, `docs/components.md`); `test/architecture/neutrality.test.ts` passes
  - evidence: The source scan places herdr in Host and src/logic/runner.herdr/. The adapter documentation names the product, and the domain model and contracts are product-neutral. test/architecture/neutrality.test.ts passes.
- [x] `docs/live-check/portable-views-090-herdr-host.md` lists the click steps
  - evidence: Retained from the review of 661560f. docs/live-check/portable-views-090-herdr-host.md lists installation, palette and view clicks, connection states, server reuse, languages, themes, width and isolated restart and cleanup.
