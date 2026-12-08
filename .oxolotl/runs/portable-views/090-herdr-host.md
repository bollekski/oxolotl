# Verification of portable-views/090-herdr-host

`review-codex` reviewed the build recorded on the story. `npm run verify` passed all 1,577
tests. The installed herdr-app 0.1.20 checked a fresh copy of the mod successfully. The desktop
interactions use the recorded live-check evidence. A separate hc 0.1.23 session with its own XDG
folders reported both agent state changes made during a core restart.

The HTTP test confirms that `project.focused` and requests with `project: null` select the
server's project even when the foreign space is in front. An explicit foreign project gets
HTTP 400. The tests confirm that an already missing foreign folder leaves `project.focused`
and `work.live` working, and an unrelated Git failure still surfaces. The agent read uses one
`hc get` record for state and timestamp and omits the finished and vanished terminals. The
reconnect tests cover changed, new and vanished agents. The findings below show where workspace
reads and reconnect recovery still fail.

## Findings

1. **A move during the Git read still breaks both project requests.**
   `src/host/herdr-app/workspaces.ts:105` runs `git branch --show-current` outside the handler
   for a vanished folder. Moving the foreign repository immediately after a successful
   `rev-parse` made `workspaces.list()` reject at that command. Both the HTTP server's
   `project.focused` and `work.live` depend on that list. Handle a folder that vanishes during
   either Git command and keep reporting other failures.
2. **The core's supported `error` status stops agent listing and snapshot reconciliation.**
   `src/host/herdr-app/session-observation.ts:145` rejects `error`. A terminal in the isolated
   core reported that state through OSC 7501, `hc get` returned it, and `observation.agents()`
   rejected the whole list. The same decoder runs on every terminal before reconciliation
   publishes any changes, so one such terminal can suppress all changes in a reconnect snapshot.
   The runner adapter already handles this state as `blocked` in
   `src/logic/runner.herdr/sessions.ts`.
3. **A malformed status is silently treated as an absent agent.**
   `src/host/herdr-app/session-observation.ts:135` treats an absent or malformed status like a
   documented null status. Returning a live `hc get` record with a string in `status` made
   `agents()` return an empty list. In a reconnect snapshot the same record would make a known
   agent appear to have finished. The fail-loud rule requires reporting malformed records with
   the source command and the next step.
