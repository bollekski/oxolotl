---
type: feature
disposition: needs-triage
---
# oxolotl's views run in any UI host and in a local browser

## Goal
A user sees and steers their work (map, runs, requirements, settings, starting a run or a
session) in Orca's editor as today and, on a runner without web panels (first adapter: herdr), in
a browser served by `oxo ui`. Both show the same views from the same code (source: conversation
with the user, 2026-12-07).

## Target picture
`docs/architecture/exchangeable-runner.svg` shows the hosts, the UI facade and the host
contracts next to the runner; its source is `docs/architecture/exchangeable-runner.architecture.json`.

## Decisions (user, 2026-12-07)
- The views of `src/host/plugin-ui/` are kept and moved, not rewritten. They speak a transport
  contract (requests and events) and oxolotl's own theme tokens instead of Orca's frame API and
  `--orca-*` variables.
- The request handlers of `src/host/plugin-worker/` become a UI facade without a product name. It
  runs in Orca's plugin worker and in the local server alike and reaches the host only through
  contracts: workspaces, session observation (feature `exchangeable-runner`), agent activity, UI
  state, settings, and the optional capabilities navigation (focus a terminal, open the editor)
  and status (status bar).
- A host reports which optional capabilities it has; a view hides what is missing. Status bar
  and terminal focus may be missing at first.
- Agent activity (which tool an agent called, the source of the map's focus badges) comes from
  oxolotl's own hooks of each agent, which the agent catalog sets up, on every runner. Orca's
  tool hook `agent.tool.after` is no longer used.
- Orca keeps loading the bundle in its custom editor: no server and no token under Orca.
- `oxo ui` serves the bundle and the facade on localhost or on an address of a private network
  the user names (first adapter: a tailnet). It requires a token, which it prints in the link it
  opens, because the server can start agents and a browser page could otherwise reach it.
- Without a host's own storage, UI state and settings live in the user's folders after the
  platform's convention, kept apart: state per project folder (on Linux under
  `~/.local/state/oxolotl/`), settings in one file (on Linux `~/.config/oxolotl/settings.json`).
  Nothing goes into the project's repository.
- In the browser, theme and language follow the system (`prefers-color-scheme`) and the browser
  (`navigator.languages`: `de*` German, else English); a section "Appearance" in the settings
  overrides both (light, dark, system; German, English, browser). Colors are Orca's default light
  and dark values of `docs/designs/orca-themes.css`. Under Orca, Orca's theme and language hold
  and the section does not show: it is an optional capability of the host.
- Out of scope: installing the views as an app (PWA), remote hosts outside the user's private
  network (`remote-hosts`).

## Today
- The views reach Orca only through `src/host/plugin-ui/frame.ts` (`orca.plugin.request`,
  `orca.plugin.on`, `orca.on("workspace.changed")`, `orca.locale`, `orca.document.get`,
  typography) and 15 `--orca-*` CSS variables.
- The plugin worker calls Orca's host API (`workspace.list`, `workspace.readContext`,
  `agents.list`, `terminal.list/read/focus`, `editor.open`, `statusBar.update`,
  `commands.run`), keeps state in `orca.storage`, reads plugin settings and follows
  `agent.tool.after` in `map-handlers.ts` for `agent-focus`.
- `oxo-read-hook-claude-code` already is an agent hook of oxolotl's own.

## herdr (plan of 2026-11-27, docs 0.9.5, not yet measured)
No plugin storage, status bar or tool hook. Pane and workspace focus exist (`--no-focus` flags);
`events.subscribe` reports agent states, `agent.read` reads a pane.

## Constraints
- Technology neutrality (`AGENTS.md`): the views, the facade and every contract name
  capabilities; a brand only in Host adapters and their facts files.
- Orca users lose nothing: every view, badge, setting and stored state works as before.
- Axolotl principle: one set of views and one facade, no second UI to keep in step.
- UI rules (`.claude/rules/ui.md`, `ui-drafts.md`) hold in both hosts.
