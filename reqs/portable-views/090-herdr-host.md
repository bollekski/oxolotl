---
type: story
blocked_by: [portable-views/080-local-server, exchangeable-runner/010-spike-facts]
review: required
built: 871eeb5859f0f6d9ff70ebd3817a19fd6593d7b4
changes: 871eeb5859f0f6d9ff70ebd3817a19fd6593d7b4 review-codex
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
  - evidence: test/cli/herdr-pane.test.ts exercises oxo init, the oxolotl palette entry and invocation of the app check. herdr-app 0.1.20 returned check passed for a fresh copy of the mod.
- [x] The palette entry opens a pane that starts or finds `oxo ui` of the space's project and shows loading, error (with the next step) and connected states
  - evidence: test/herdr-app/pane.test.ts verifies finding or starting the server for the Git root of the pane space. mod/main.js renders loading, error with a next step and retry, and connected states. test/cli/herdr-pane.test.ts verifies the HTTP project boundary with two projects. The recorded desktop check covers opening from the palette.
- [x] The pane switches between the views in the order of the HTML editor; texts come from oxolotl's text modules in the app's language, English otherwise
  - evidence: test/herdr-app/pane.test.ts checks the view order against the HTML editor, keyboard traversal, generated English and German labels and English fallback. mod/main.js uses the shared order and text modules for mouse and keyboard navigation.
- [x] `herdr` appears only in the Host adapter, the mod and `docs/herdr-facts.md`; `test/architecture/neutrality.test.ts` passes
  - evidence: test/architecture/neutrality.test.ts passed. The pane binding and mod live under Host, the adapter facts are in docs/herdr-facts.md, and the facade, logic contracts and models stay product-neutral.
- [x] `docs/live-check/portable-views-090-herdr-host.md` lists the click steps
  - evidence: docs/live-check/portable-views-090-herdr-host.md lists installation, palette and view clicks, connection states, server reuse, locale, themes, width, the HTTP checks, the isolated core restart and cleanup.
