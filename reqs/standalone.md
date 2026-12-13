---
type: feature
disposition: needs-triage
blocked_by: [release-2]
---
# oxolotl standalone: the views in a local browser

## Goal
A user without a product UI that hosts oxolotl sees and steers their work in a browser served by
`oxo ui`, with the same HTML views as in Orca's editor (source: conversation with the user,
2026-12-07; split from feature `portable-views`, which keeps the UI facade, the host contracts
and the native views of the herdr app). Later this grows into "oxolotl standalone".

## Decisions (user, 2026-12-07)
- The HTML views of `src/host/plugin-ui/` are kept and moved, not rewritten. They speak a
  transport contract (requests and events) and oxolotl's own theme tokens instead of Orca's frame
  API and `--orca-*` variables.
- `oxo ui` (feature `portable-views`) also serves the bundle, on localhost or on an address of a
  private network the user names (first adapter: a tailnet). The token from `portable-views`
  comes in the link it prints and opens.
- In the browser, theme and language follow the system (`prefers-color-scheme`) and the browser
  (`navigator.languages`: `de*` German, else English); a section "Appearance" in the settings
  overrides both (light, dark, system; German, English, browser). Colors are Orca's default light
  and dark values of `docs/designs/orca-themes.css`. Under Orca, Orca's theme and language hold
  and the section does not show: it is an optional capability of the host.
- Out of scope: installing the views as an app (PWA), remote hosts outside the user's private
  network (`remote-hosts`).

## Constraints
- Technology neutrality (`AGENTS.md`): the views name capabilities; a brand only in the Orca
  binding.
- Orca users lose nothing: every view looks and behaves as before.
- UI rules (`.claude/rules/ui.md`, `ui-drafts.md`) hold in Orca and in the browser.
