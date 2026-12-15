---
type: story
blocked_by: [standalone/010-transport-and-tokens, portable-views/080-local-server]
review: required
built: 10cc5209bc0d9ecec8809a5e786686fb5656f496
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
  - evidence: Headless Chromium opened the printed link and rendered the project map, requirements tree and settings. test/cli/ui.test.ts checks the link, bundle, token and runs.start followed by runs.list.
- [x] With no override, the views show dark when the system is dark and German when the browser's first language starts with `de`, else English
  - evidence: test/plugin-ui/browser.test.ts checks system light and dark and the first language, including de-CH and French before German. Chromium rendered oxo-dark with forced dark mode.
- [x] Choosing light, dark, German or English under "Appearance" changes the views at once and holds after a restart of `oxo ui`; under Orca and in the herdr app the section does not show
  - evidence: test/cli/ui.test.ts restores dark and German after restart. binding/browser.ts applies the theme and reloads for a locale change. settings/page.ts mounts Appearance only with the browser transport. The native pane is unchanged.
- [x] With a named address of a private network the server listens there and nowhere else
  - evidence: test/plugin-ui/browser.test.ts covers private IPv4, shared address space, IPv6 and rejected addresses. test/cli/ui.test.ts binds ::1 and verifies connection refusal on 127.0.0.1 at the same port.
- [x] `docs/live-check/standalone-020-browser-views.md` lists the click steps in both languages and themes
  - evidence: docs/live-check/standalone-020-browser-views.md covers the four language and theme combinations, restart, run start, private address and both embedded hosts.
