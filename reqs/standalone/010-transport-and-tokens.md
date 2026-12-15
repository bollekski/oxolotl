---
type: story
review: required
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
- [ ] In Orca, every view looks and behaves as before in both languages and both themes; existing tests pass unchanged in their assertions
- [ ] No file of the views outside the Orca binding names `orca` or a `--orca-*` variable; an architecture test checks it
- [ ] A test drives a view through a fake transport: a request reaches the fake and its answer shows in the view
