# Run report of portable-views/090-herdr-host

## Findings

- The story's Context calls for workspace, session observation, and navigation adapters. The
  pane reaches `localFacade` in `src/host/ui-composition/local-ui.ts`, which supplies a synthetic
  project workspace, `unobserved`, and `navigation: null`. `host.capabilities` therefore reports
  navigation unavailable, and the facade cannot observe or focus agents of the app. Bind the
  app's workspaces, observation, and navigation through the existing host interfaces, with status
  still unavailable as specified. Exercise the bindings through the facade.
