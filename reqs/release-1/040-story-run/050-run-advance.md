---
type: story
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Nachbessern nach unmet

## Goal
`oxo run advance` legt nach einem verify mit delivery `unmet` eine fix- und eine neue verify-Task an, bis die Fix-Grenze der Pipeline erreicht ist.

## Context
Changes: `src/logic/pipeline.contract/index.ts`, `src/logic/pipeline/index.ts`, `src/logic/pipeline/advance.test.ts`, `src/logic/runner.orca/index.ts`, `src/host/cli/run.ts`, `docs/cli-json.md`, `test/cli/run.test.ts`

- ADR-0012: einzige Entscheidung von oxolotl im Lauf. Deterministisch, gegen ein Fake von
  `runner.contract` testbar (Spec).
- delivery der Story aus `logic/work.contract` (Seitenreferenz nach ADR-0008), gelesen im
  Worktree des Laufs.
- Die Runden zählt `run advance` aus den Tasks des Runs über das Titelpräfix (`docs/domain-model.md`, „Runs“); nichts
  wird gespeichert (Domain Model, „Nothing is mirrored“).
- `--from <handle>` braucht Orca für `task-create` (`docs/orca-facts.md`).

## Acceptance criteria
- [x] Bei delivery `verified` legt `run advance` nichts an und meldet `done`
- [x] Bei `unmet` unter der Grenze legt es eine fix-Task und eine verify-Task mit `deps` auf die fix-Task an
- [x] An der Grenze legt es nichts an und meldet `limit_reached` mit den offenen Kriterien
- [x] Ein zweiter Aufruf nach demselben verify legt keine weitere Runde an
- [x] `run advance --json` ist in `docs/cli-json.md` beschrieben
- [x] `npm run verify` läuft grün

## Addendum

- `run advance` takes `--pipeline <name>` like `run start`, default `default`: without it the
  command cannot know the fix limit. The coordinator's brief passes the run's pipeline.
- The test lives in `test/logic/run-advance.test.ts`, not in `src/logic/pipeline/`: AGENTS.md keeps
  tests under `test/`.
- The runner finds the run by its objective `<story>: …` through `run-list` (measured 1.4.272,
  `docs/orca-facts.md`); `Runner` gains `runOf` and `addTasks`. A second call while the latest
  round's verify task has not completed answers `round_open`.
- Whether Orca accepts `task-create --run` from the coordinator's handle on a run the sender terminal
  created is not measured; `070-real-run` shows it.
