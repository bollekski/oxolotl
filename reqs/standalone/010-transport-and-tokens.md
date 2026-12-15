---
type: story
review: required
built: 42eb1b6408f950796a50e9eca800abf358f746eb
---
# The views speak a transport and oxolotl's own theme tokens

## Goal
The views no longer know Orca: requests, events, language and theme reach them through a
transport contract and oxolotl's own CSS tokens, which the Orca binding fills.

## Context
- Today every view reaches Orca through `src/host/plugin-ui/frame.ts` and 15 `--orca-*`
  variables (feature `portable-views`, section "Today").
- Structure change only, no visible change in Orca.
- Design: deliberately without design (no visible change).

## Acceptance criteria
- [x] In Orca, every view looks and behaves as before in both languages and both themes; existing tests pass unchanged in their assertions
  - evidence: npm run verify passed all 1800 tests with existing assertions intact. Both text catalogs and all 15 live color aliases match the previous editor. npm run deploy succeeded. Manual steps in docs/live-check/standalone-010-transport-and-tokens.md.
- [x] No file of the views outside the Orca binding names `orca` or a `--orca-*` variable; an architecture test checks it
  - evidence: test/architecture/view-transport.test.ts checks every view file outside binding/ for the host name and checks every --oxo-* color against its live host variable.
- [x] A test drives a view through a fake transport: a request reaches the fake and its answer shows in the view
  - evidence: test/plugin-ui/runs-page.test.ts connects a fake transport, observes runs.list for /project and checks the returned run and task text in the rendered page.
