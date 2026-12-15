---
type: bug
review: required
built: a1a05bb088da89a4033ba7109426be1d68b39484
---
# # The GitHub workflows run actions by tag instead of by commit

## Goal
A changed tag of a foreign action cannot change what runs when oxolotl is verified or published.

## Context
Finding of the security audit before release 1, confirmed on 2026-12-15: `verify.yml` and
`publish-npm.yml` under `.github/workflows/` use `actions/checkout@v7` and
`actions/setup-node@v7`. The second workflow publishes to npm.

## Acceptance criteria
- [x] Every `uses:` under `.github/workflows/` names a full commit SHA with its version as a comment
  - evidence: All six uses in .github/workflows/{verify,publish-npm}.yml match the full commit IDs returned by git ls-remote for actions/checkout v7.0.1 and actions/setup-node v7.2.0, with those versions in comments.
- [ ] The workflow `verify` passes on GitHub with the pinned actions
  - unmet: GitHub Verify runs on pull requests or pushes to main. No GitHub run is available for this local change.
