---
type: story
blocked_by: [portable-views/080-local-server, exchangeable-runner/010-spike-facts]
review: required
built: 30e4c0ea19bcc1a091eb9bf77c2e46acdc673014
changes: d7d68220ab2738caf2ec4d43d89a957bd3b2bbeb review-codex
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
  - evidence: In a real hc 0.1.23 terminal, oxo init --json reported the installed mod directory and exited 0. Herdr app 0.1.20 returned check passed for that directory. The isolated window showed oxolotl under Mod in the command palette.
- [x] The palette entry opens a pane that starts or finds `oxo ui` of the space's project and shows loading, error (with the next step) and connected states
  - evidence: Herdr app 0.1.20: the palette entry opened the pane, which connected to the oxo ui it started (screenshots of connecting, connected and the non-Git error with Try again; a second pane reused the one server). Since 7b29b44 that server binds the app: live on 2026-12-08 host.capabilities answered navigation true, status false; project.focused named the repository root of a space whose folder was its src/; work.live listed the space's claude as blocked without the shell; terminal.peek read its trust dialog; accepting it posted agent-state.changed; terminal.focus showed its tab; requirements.sourceControl opened the Changes panel. test/herdr-app/host.test.ts drives the same requests through the facade.
- [x] The pane switches between the views in the order of the HTML editor; texts come from oxolotl's text modules in the app's language, English otherwise
  - evidence: The isolated window showed Work, Runs, Settings and Map/List in the HTML editor order. Clicking Map and pressing Right twice opened Runs. test/herdr-app/pane.test.ts checks the order against editorPages, the generated English and German texts and fallback for other locales.
- [x] `herdr` appears only in the Host adapter, the mod and `docs/herdr-facts.md`; `test/architecture/neutrality.test.ts` passes
  - evidence: The binding, including workspaces.ts, session-observation.ts and navigation.ts, is in src/host/herdr-app and the CLI composition root; its facts are in docs/herdr-facts.md. test/architecture/neutrality.test.ts passed in npm run verify at 7b29b44 (119 files, 1573 tests).
- [x] `docs/live-check/portable-views-090-herdr-host.md` lists the click steps
  - evidence: docs/live-check/portable-views-090-herdr-host.md lists fixture, init and check, palette and view switches, connection states, server reuse, locale, themes, narrow width and, as step 9, the host binding through the server's requests and events.
