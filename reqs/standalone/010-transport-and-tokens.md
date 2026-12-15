---
type: story
review: required
built: 42eb1b6408f950796a50e9eca800abf358f746eb
verified: 6f38780d41919e7ee0e94aff1cd4548891081ba5 review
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
  - evidence: npm run verify passes 141 files and 1800 tests; the changed tests differ only in their setup and one added assertion. Compared with the parent of the build, en and de hold the same texts and the CSS differs only in the token prefix and comments. A live shot of the Runs view in Orca (dark, English) shows the theme colors without errors. Light and German: click steps in docs/live-check/standalone-010-transport-and-tokens.md.
- [x] No file of the views outside the Orca binding names `orca` or a `--orca-*` variable; an architecture test checks it
  - evidence: test/architecture/view-transport.test.ts reads every file under src/host/plugin-ui outside binding/ and finds no orca in any case, and checks that binding/theme.ts maps every --oxo-* token used; a separate grep over the same files found none either.
- [x] A test drives a view through a fake transport: a request reaches the fake and its answer shows in the view
  - evidence: test/plugin-ui/runs-page.test.ts, 'waits until shown and keeps the first request on returning to the tab': connect() installs a fake transport, runs.list reaches it with /project and the answered run shows in the page.
