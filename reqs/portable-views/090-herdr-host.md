---
type: story
blocked_by: [portable-views/080-local-server, exchangeable-runner/010-spike-facts]
review: required
built: 30e4c0ea19bcc1a091eb9bf77c2e46acdc673014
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
  - evidence: In a herdr app terminal, oxo init printed 'Installed the herdr app's pane in ~/.config/herdr-app/mods/oxolotl; open it with "oxolotl" in the app's command palette.' and herdr-app check passed for the folder (app 0.1.20, 2026-12-08). mod.json carries the palette entry "oxolotl" (pane.split right with the mod). test/cli/herdr-pane.test.ts checks install, check call, --json pane and a refused check; test/herdr-app/pane.test.ts the palette entry. Choosing the entry by hand is step 2 of the live check.
- [x] The palette entry opens a pane that starts or finds `oxo ui` of the space's project and shows loading, error (with the next step) and connected states
  - evidence: Live in herdr-app 0.1.20: pane.split with the mod in a space of a scratch project started oxo ui through hc run and showed 'Connected to oxo ui · <project>'; a second pane found the same server by its labels (one terminal); a space outside a Git repository showed the error with git's message, the next step and 'Try again'; loading shows a spinner with 'Starting oxo ui …'. test/herdr-app/pane.test.ts covers find, start, ended, silent, refused token and no launch; test/cli/herdr-pane.test.ts the labels oxo ui sets and removes.
- [x] The pane switches between the views in the order of the HTML editor; texts come from oxolotl's text modules in the app's language, English otherwise
  - evidence: src/host/herdr-app/mod/views.js orders Map, List, Runs, Settings as the HTML editor's head (Work with Map/List, Runs, Settings); test/herdr-app/pane.test.ts checks it against editorPages and steps with arrow keys. oxo init writes texts.js from src/host/plugin-ui/texts en/de (new section pane); the pane picks the language of LC_ALL/LC_MESSAGES/LANG, since herdr-app has no language setting (docs/herdr-facts.md), English otherwise; tested for de_DE, de-AT, fr_FR, C and empty. German live view not shot; step 6 of the live check.
- [x] `herdr` appears only in the Host adapter, the mod and `docs/herdr-facts.md`; `test/architecture/neutrality.test.ts` passes
  - evidence: herdr appears in src/host/herdr-app/ (adapter and mod), src/host/cli/main.ts (Host composition root), docs/herdr-facts.md and docs/components.md (the binding's docs per AGENTS.md); none in plugin-ui texts, contracts or logic. test/architecture/neutrality.test.ts passes within npm run verify.
- [x] `docs/live-check/portable-views-090-herdr-host.md` lists the click steps
  - evidence: docs/live-check/portable-views-090-herdr-host.md lists the click steps for init, palette entry, loading, connected, view switching, finding the running server, the error state, German, light and dark theme and 320 px width (kept local like the other live-check files, which .git/info/exclude leaves out of Git).
