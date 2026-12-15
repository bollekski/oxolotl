---
type: bug
review: required
built: a1a05bb088da89a4033ba7109426be1d68b39484
verified: 260cb1681789a44e0c461d3d2b37d46c04371e52 review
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
  - evidence: All six uses in .github/workflows/verify.yml and publish-npm.yml name a full commit SHA with its version as a comment; git ls-remote returns the same SHAs for actions/checkout v7.0.1 and actions/setup-node v7.2.0.
- [x] The workflow `verify` passes on GitHub with the pinned actions
  - evidence: https://github.com/bollekski/oxolotl/actions/runs/49542631537: Verify passed on 2026-12-15 (jobs verify and windows) for a branch from origin/main with the two workflow files of a1a05bb.
