---
type: feature
disposition: ready-for-agent
blocked_by: [pa, pa/400-delivery]
---
# oxolotl installs its skills only with the user's consent and removes them again

## Goal
oxolotl writes into an agent's skill folders of a project (`.claude/skills`, `.agents/skills`)
only in a step the user confirms, never overwrites a file it did not install, and removes exactly
the files it installed on request. Orca's plugin directory asks for this before listing oxolotl
(review of `bollekski.oxolotl@0.1.2`, https://github.com/bollekski/oxolotl/issues/1).

## Decisions (user, 2026-12-08)
- The fixes land on `main`, not on a branch from `v0.1.2`; they apply to every host.
- The next release waits for the herdr work (features `exchangeable-runner`, `portable-views`).
- The reply in the issue promised: an explicit install step showing the target paths, prefixed
  skill folders, no touching of foreign files, a removal action, and a closing comment with
  pointers to the changes per finding.
