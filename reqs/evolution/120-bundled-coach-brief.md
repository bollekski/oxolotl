---
type: story
refs: [docs/evolution.md]
disposition: ready-for-agent
review: required
built: 0c049ac01c1d3354f7342a65e18e5d74033e4aaa
---
# The coach starts in every project, with a brief that comes with oxolotl

## Goal
Whoever turns on evolution can start the coach without writing its brief first.

## Context
- Decided with the user on 2026-12-16, while shaping `runs-list`: the window gets a way to start the coach, and oxolotl delivers the brief so that the start works outside this repository.
- Today `Evolution.startCoach` (`src/logic/evolution/index.ts`) refuses without `.oxolotl/evolution/coach.md`. A search of `src/` and `skills/` on 2026-12-16 found nothing that writes this file; setup (`skills/oxo-setup/factory.md`, "Coaching") saves only the setting.
- The brief of this repository, `.oxolotl/evolution/coach.md`, is the starting point. Take out whatever holds only for oxolotl's own repository, and name no product, as `AGENTS.md` demands.
- A brief in the project wins over the delivered one, so this repository keeps its own.
- Design: deliberately without design (command line and package content only).
- Size: one file, one fallback behind the existing contract, its packaging and tests, which fits a session.

## Acceptance criteria
- [x] In a project with evolution on and without `.oxolotl/evolution/coach.md`, `oxo evolve` starts a coach session with the delivered brief and the autonomy level
  - evidence: test/cli/evolve.test.ts starts on demand without a project brief and checks the bundled prompt and autonomy level 2.
- [x] With a `.oxolotl/evolution/coach.md` in the project, the session gets that brief
  - evidence: test/cli/evolve.test.ts checks the exact custom prompt and autonomy line.
- [x] The start after a merge uses the same choice of brief
  - evidence: test/logic/evolution.test.ts checks after-run with both a missing brief and a project brief.
- [x] The start writes no brief into the project
  - evidence: test/cli/evolve.test.ts checks ENOENT after the default start and unchanged contents after a custom start.
- [x] The delivered brief names no path, item or history of oxolotl's own repository
  - evidence: src/logic/evolution/coach-brief.ts uses shared project paths and CLI names, with no repository-specific references, item IDs or history.
- [x] The installed package and the plugin both contain the brief, covered by a test or a check of the package content
  - evidence: test/package/pack.test.ts checks the compiled CLI brief and the plugin source brief in npm pack. scripts/release-tree.ts ships src.
- [x] `docs/cli-json.md`, `docs/evolution.md` and the help of `oxo evolve` describe the delivered brief and how a project replaces it
  - evidence: docs/cli-json.md, docs/evolution.md and the output of oxo evolve --help explain the bundled brief and project override.
