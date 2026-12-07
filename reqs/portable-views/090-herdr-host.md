---
type: story
blocked_by: [portable-views/080-local-server, portable-views/010-spike-host-facts, exchangeable-runner/080-runner-herdr]
---
# The herdr app shows an oxolotl pane that reaches the facade

## Goal
A user of the herdr app opens oxolotl as a pane beside their terminals. The pane is connected to
the project's `oxo ui` and switches between oxolotl's views, which stories 100 to 150 fill.

## Context
- Measured facts: story 010. Runner: `exchangeable-runner/080`. Facade over HTTP of `oxo ui`:
  story 080 and the feature spec's decisions of 2026-12-07.
- herdr implementations of workspaces, session observation and navigation; status stays
  missing. The mod's source lives in `src/host/herdr-app/mod/`, next to the Host binding in
  `src/host/herdr-app/` (`.claude/rules/ui-herdr-app.md`); `oxo init` installs it
  under the app's `mods/` folder.
- Design: the HTML editor's navigation between views is authoritative for structure, states and
  texts; the look comes from the herdr app's theme and shipped mods (feature spec).

## Acceptance criteria
- [ ] `oxo init` in a terminal of the herdr app installs the mod and a palette entry "oxolotl"; `herdr-app check` passes for the mod
- [ ] The palette entry opens a pane that starts or finds `oxo ui` of the space's project and shows loading, error (with the next step) and connected states
- [ ] The pane switches between the views in the order of the HTML editor; texts come from oxolotl's text modules in the app's language, English otherwise
- [ ] `herdr` appears only in the Host adapter, the mod and `docs/herdr-facts.md`; `test/architecture/neutrality.test.ts` passes
- [ ] `docs/live-check/portable-views-090-herdr-host.md` lists the click steps
