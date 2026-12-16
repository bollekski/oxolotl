---
type: story
refs: [docs/evolution.md]
disposition: ready-for-agent
review: required
built: 0c049ac01c1d3354f7342a65e18e5d74033e4aaa
verified: 7647bd63de4228e04469722497f27e46e198f4ac review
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
  - evidence: test/cli/evolve.test.ts 'starts on demand with project brief undefined' runs the built CLI without the file and finds the bundled brief and autonomy level 2 in the launch prompt; test/logic/evolution.test.ts covers the levels 2 and 3
- [x] With a `.oxolotl/evolution/coach.md` in the project, the session gets that brief
  - evidence: test/cli/evolve.test.ts 'starts on demand with project brief "# Custom\n"' compares the whole prompt: the project's brief and the autonomy line, nothing of the bundled brief
- [x] The start after a merge uses the same choice of brief
  - evidence: startCoach and afterMerge both launch through launchCoach in src/logic/evolution/index.ts, which alone chooses the brief; test/logic/evolution.test.ts 'starts one session with after-run' covers the missing and the project brief
- [x] The start writes no brief into the project
  - evidence: test/cli/evolve.test.ts finds no .oxolotl/evolution/coach.md after a start without one and an unchanged file after a start with one
- [x] The delivered brief names no path, item or history of oxolotl's own repository
  - evidence: Compared the rendered brief with .oxolotl/evolution/coach.md: the reference to docs/evolution.md is gone, every path comes from product.model and exists in any project, no item id and no history; test/architecture/neutrality.test.ts finds no brand
- [x] The installed package and the plugin both contain the brief, covered by a test or a check of the package content
  - evidence: test/package/pack.test.ts finds dist/logic/evolution/coach-brief.js and src/logic/evolution/coach-brief.ts in the package; test/scripts/release-tree.test.ts runs the CLI from the plugin's release tree, which fails without the imported brief
- [x] `docs/cli-json.md`, `docs/evolution.md` and the help of `oxo evolve` describe the delivered brief and how a project replaces it
  - evidence: docs/cli-json.md section evolve, docs/evolution.md 'Trigger and autonomy' and the output of oxo evolve --help name the bundled brief and .oxolotl/evolution/coach.md as its replacement
