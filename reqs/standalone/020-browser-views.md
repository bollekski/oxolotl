---
type: story
blocked_by: [standalone/010-transport-and-tokens, portable-views/080-local-server]
review: required
built: 10cc5209bc0d9ecec8809a5e786686fb5656f496
verified: 7f3ca44fc0b253507a11c5c04ddc960631ae6b58 review
---
# `oxo ui` serves the views to a browser

## Goal
A user opens oxolotl's views in a browser without Orca: `oxo ui` serves the bundle next to the
UI facade and prints the link.

## Context
- Binding, token, theme and language: feature spec "Decisions". The server of
  `portable-views/080` knows the project folder, keeps UI state and settings in files and
  reports neither optional capability.
- The section "Appearance" is new UI in the settings view.
- Design: deliberately without design. The user approved building Appearance without a draft on 2026-12-15. Every other view stays as in Orca.

## Acceptance criteria
- [x] `oxo ui` in a project prints a link with the token; opening it shows the requirements, runs and settings of that project, and a run started there appears in `oxo`'s run list
  - evidence: Review: headless Chromium opened the link printed by oxo ui on a copy of test/fixtures/run and showed its requirements, runs page and settings. test/cli/ui.test.ts checks the link with its token, 401 without it, and runs.start followed by the run in runs.list.
- [x] With no override, the views show dark when the system is dark and German when the browser's first language starts with `de`, else English
  - evidence: Review: in headless Chromium, languages de-CH,en with a dark system gave German and dark; fr,de with a light system gave English and light; switching the system to dark changed the open page. test/plugin-ui/browser.test.ts holds the rules.
- [x] Choosing light, dark, German or English under "Appearance" changes the views at once and holds after a restart of `oxo ui`; under Orca and in the herdr app the section does not show
  - evidence: Review: in headless Chromium, choosing light and dark changed the page at once, German reloaded it in German, and both held after a restart of oxo ui on a new port with a light system and French browser. Only binding/browser.ts provides transport.appearance; the Orca binding and the herdr mod have none, so settings/page.ts adds no section there (read in code, not opened live).
- [x] With a named address of a private network the server listens there and nowhere else
  - evidence: test/cli/ui.test.ts binds ::1 and gets ECONNREFUSED on 127.0.0.1 at the same port, and refuses 0.0.0.0; test/plugin-ui/browser.test.ts accepts private ranges and refuses public, wildcard and named addresses. ui-server/index.ts passes the checked address to server.listen.
- [x] `docs/live-check/standalone-020-browser-views.md` lists the click steps in both languages and themes
  - evidence: Review: docs/live-check/standalone-020-browser-views.md has steps for all four combinations of language and theme, restart, run start, private address and both embedded hosts.
