---
type: bug
review: required
---
# # The GitHub workflows run actions by tag instead of by commit

## Goal
A changed tag of a foreign action cannot change what runs when oxolotl is verified or published.

## Context
Finding of the security audit before release 1, confirmed on 2026-12-15: `verify.yml` and
`publish-npm.yml` under `.github/workflows/` use `actions/checkout@v7` and
`actions/setup-node@v7`. The second workflow publishes to npm.

## Acceptance criteria
- [ ] Every `uses:` under `.github/workflows/` names a full commit SHA with its version as a comment
- [ ] The workflow `verify` passes on GitHub with the pinned actions
