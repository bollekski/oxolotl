---
category: architecture
refs: [portable-views, exchangeable-runner/020-adrs]
---

# oxolotl's views run in any UI host through one facade

The views talk to oxolotl through a transport contract and a UI facade. The transport carries
the views' requests and the facade's events; the plugin channel of the host is its first
implementation, HTTP on loopback the second. The UI facade holds every request handler without a
product name and runs unchanged in the host's plugin worker and in a local server. It reaches the
host only through contracts: workspaces, session observation, agent activity, UI state and
settings, and the optional capabilities navigation (focus a terminal, open the editor) and
status (status bar). Decided by the user on 2026-12-07.

- **Optional capabilities.** A host reports which optional capabilities it has, and a view hides
  what is missing. A new host can start without a status bar or terminal focus.
- **Native views for a host without HTML.** A host that cannot show HTML (the herdr app, whose
  mods describe native elements) gets a native counterpart of every view, a second rendering. The
  facade, its requests and events, the texts and, where the host can load them, the view models
  stay one; the HTML view stays authoritative for structure, states and texts.
- **Agent activity from oxolotl's own hooks.** Which tool an agent called, the source of the map's
  focus badges, comes from hooks of oxolotl's own that the agent catalog sets up in each agent, on
  every runner.
- **Server binding and token.** `oxo ui` serves the facade over HTTP on loopback by default. For browser views,
  the user can name a single private address (feature `standalone`). Every data request
  carries a token. A host that loads the bundle in its own editor (Orca, the first host)
  needs neither server nor token. A herdr app mod gets the token through `props` of
  the pane or tab that opens it, or by reading a file; `exec` of `oxo` failed there without node on
  the app's `PATH` (story `exchangeable-runner/010`, `docs/herdr-facts.md`).
- **UI state without host storage.** Without a host's own storage, UI state lives per project
  folder and settings in one file, both in the user's folders after the platform's convention,
  never in the project's repository.

## Options considered

- **A facade per host**, each host binding its own handlers: no shared layer to design, but every
  request, rule and text exists once per host and drifts. Rejected for one facade behind
  contracts.
- **Only a browser for a host without HTML**, no native views: one rendering, but the views leave
  the host's window and lose its look, focus and keyboard. Rejected for native views over the
  shared facade; the views in a plain browser stay a feature of their own (`standalone`).
- **The host's tool hook** for agent activity (Orca's `agent.tool.after`, used until now): no
  hook of oxolotl's own to install, but a host without such a hook (the herdr app has none) shows
  no badges. Rejected for oxolotl's own hooks, which work on every runner.
- **A server without token**: no token to hand to a view, but the server can start agents, and any
  local page or process could reach it on loopback. Rejected; the token stays even on loopback.

## Consequences

- The plugin worker's handlers move into the facade; the Orca-specific calls move behind the host
  contracts' Orca implementations (`docs/components.md`, "Target: exchangeable runner and
  portable views").
- Every view needs a state for a missing optional capability.
- A change to a view's structure or texts changes the native counterpart too.
