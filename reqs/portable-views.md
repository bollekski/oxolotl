---
type: feature
disposition: ready-for-agent
---
# oxolotl's views run in each product's own UI

## Goal
A user sees and steers their work (map, runs, requirements, pipelines, settings, starting a run
or a session) inside the product they work in: in Orca's editor as today, and in a host whose UI
cannot show HTML (first adapter: the herdr desktop app) as native views of that host. Every host
gets its answers from the same UI facade (source: conversation with the user, 2026-12-07).

## Target picture
`docs/architecture/exchangeable-runner.svg` shows the hosts, the UI facade and the host
contracts next to the runner; its source is `docs/architecture/exchangeable-runner.architecture.json`.

## Decisions (user, 2026-12-07)
- The request handlers of `src/host/plugin-worker/` become a UI facade without a product name. It
  runs in Orca's plugin worker and in a local server alike and reaches the host only through
  contracts: workspaces, session observation (feature `exchangeable-runner`), agent activity, UI
  state, settings, and the optional capabilities navigation (focus a terminal, open the editor)
  and status (status bar).
- A host reports which optional capabilities it has; a view hides what is missing. Status bar
  and terminal focus may be missing at first.
- Agent activity (which tool an agent called, the source of the map's focus badges) comes from
  oxolotl's own hooks of each agent, which the agent catalog sets up, on every runner. Orca's
  tool hook `agent.tool.after` is no longer used.
- Orca keeps loading the bundle in its custom editor: no server and no token under Orca.
- herdr means the herdr desktop app on herdr-core. Its UI shows oxolotl natively: every view
  (map with live view, requirements, runs, pipelines, settings, start dialog) gets a native
  counterpart in a herdr app mod. This is a second rendering of the views; the facade, its
  requests and events, the texts and, where the mod can load them, the view models stay one.
- `oxo ui` serves the facade over HTTP on loopback to such a mod, because a mod has `fetch` and
  `exec` but no Node APIs. It requires a token, because the server can start agents and any local
  page could otherwise reach it. How the mod gets the token is measured in story `exchangeable-runner/010`.
- Without a host's own storage, UI state and settings live in the user's folders after the
  platform's convention, kept apart: state per project folder (on Linux under
  `~/.local/state/oxolotl/`), settings in one file (on Linux `~/.config/oxolotl/settings.json`).
  Nothing goes into the project's repository.
- Authoritative for each native view: the HTML view of Orca for structure, states and texts; the
  herdr app's theme colors and shipped mods for the look. No separate drafts.
- Out of scope: the views in a browser without a product UI (feature `standalone`), herdr's
  terminal program (TUI), whose plugins get terminal panes only.

## Today
- The views reach Orca only through `src/host/plugin-ui/frame.ts` (`orca.plugin.request`,
  `orca.plugin.on`, `orca.on("workspace.changed")`, `orca.locale`, `orca.document.get`,
  typography) and 15 `--orca-*` CSS variables.
- The plugin worker calls Orca's host API (`workspace.list`, `workspace.readContext`,
  `agents.list`, `terminal.list/read/focus`, `editor.open`, `statusBar.update`,
  `commands.run`), keeps state in `orca.storage`, reads plugin settings and follows
  `agent.tool.after` in `map-handlers.ts` for `agent-focus`.
- `oxo-read-hook-claude-code` already is an agent hook of oxolotl's own.
## herdr app (docs of v0.1.20 in `defaults/AGENTS.md` of `herdrdev/herdr-app`, read 2026-12-07, not yet measured)
- A separate program from herdr's TUI; they don't share agents. `herdr-app` is the window,
  herdr-core (`hc`) runs every terminal and agent and keeps them when the window closes.
- The UI is files under `~/.config/herdr-app/`: `layouts/*.json`, `keys.json`, `settings.json`,
  `themes/`, `mods/<name>/` (`main.js`, `mod.json`), applied live; `herdr-app check <mod>`
  checks a mod, `herdr-app shot` saves the window as PNG.
- Mods are JavaScript on gpui-kit that describes native GPUI elements: no HTML, CSS, web view,
  Node APIs or `setTimeout`. Types: `gpui-kit.d.ts`, `herdr.d.ts`. Images and SVGs only from
  files under the config folder (`image()`, `svg()`).
- A mod can: be a pane beside terminals (`pane.split {mod, props}`), a layout block, an overlay
  or a palette entry; read spaces, tabs, panes, terminals and agents; run app commands
  (`pane.focus`, `agent.focus`, `tab.new`, ...); `exec` programs; `fetch` URLs; keep state
  (`localStorage`, `shared()`); post toasts (`notify`); read layout options and the theme.
- Agents report `working`, `blocked`, `idle`, `done` (OSC 7501). No tool hook; mods are
  unsandboxed trusted code.

## Constraints
- Technology neutrality (`AGENTS.md`): the views, the facade and every contract name
  capabilities; a brand only in Host adapters and their facts files.
- Orca users lose nothing: every view, badge, setting and stored state works as before.
- Axolotl principle: one facade and one set of texts; a second rendering only for a host that
  cannot show HTML (decision above).
- UI rules (`.claude/rules/ui.md`, `ui-drafts.md`) hold for the HTML views; texts, the four
  states, keyboard operation and labels hold for the native views too.
