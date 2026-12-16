---
type: story
refs: [docs/evolution.md]
disposition: ready-for-agent
review: required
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
- [ ] In a project with evolution on and without `.oxolotl/evolution/coach.md`, `oxo evolve` starts a coach session with the delivered brief and the autonomy level
- [ ] With a `.oxolotl/evolution/coach.md` in the project, the session gets that brief
- [ ] The start after a merge uses the same choice of brief
- [ ] The start writes no brief into the project
- [ ] The delivered brief names no path, item or history of oxolotl's own repository
- [ ] The installed package and the plugin both contain the brief, covered by a test or a check of the package content
- [ ] `docs/cli-json.md`, `docs/evolution.md` and the help of `oxo evolve` describe the delivered brief and how a project replaces it
