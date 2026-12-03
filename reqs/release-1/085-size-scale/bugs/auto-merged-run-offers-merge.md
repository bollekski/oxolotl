---
type: bug
skill: mattpocock-skills:tdd
review: required
built: fa6d1ccbe7e55dcf31bdc673b84ebaf99631c3e0
verified: 902de407bb3e88861997e2d9628a0da6808bb3af review
---
# Runs-Panel bietet nach einem Auto-Merge weiter die Merge-Aktion an

## Observed
Merged ein Lauf bei `merge: auto` seinen Branch selbst, kann das Runs-Panel den Lauf weiter als ungemergt führen und die Merge-Aktion anbieten. Hinweis des Builders von `release-1/085-size-scale/020-gates-in-runs`.

## Expected
Ein Lauf, dessen Branch gemergt ist, steht im Runs-Panel als gemergt und bietet keine Merge-Aktion an.

## Reproduction
1. In einem Projekt mit wirksamem Gate `merge: auto` im Runs-Panel einen Lauf mit eigenem Worktree starten.
2. Warten, bis der Coordinator den Lauf-Branch gemergt hat, und sein Terminal schließen.
3. Den Lauf im Runs-Panel ansehen.

## Out of scope
Der Merge über die Aktion im Panel markiert den Lauf als gemergt (`test/plugin-worker/runs.test.ts`).

## Context
Aus dem Code abgeleitet, noch nicht in Orca reproduziert. Das Panel blendet die Aktion allein nach `merged` im Lauf-Index des Plugin-Speichers aus (`mergeOf` in `src/host/plugin-ui/runs/model.ts`). Dieses Feld setzt nur `mergeRun` in `src/host/plugin-worker/run-list.ts` über `markMerged`. Der Auto-Merge (`src/logic/pipeline/auto-merge.ts`) läuft in der CLI `run advance` und schreibt den Index nicht. `oxo run merge` geht denselben Weg am Index vorbei.

## Acceptance criteria
- [x] Die Reproduktion zeigt den Lauf als gemergt und ohne Merge-Aktion
  - n/a: User decision 2026-12-03: the user runs the live check per docs/live-check/release-1-085-size-scale-bugs-auto-merged-run-offers-merge.md later and opens a new bug if it fails.
- [x] Ein Regressionstest unter `test/`, der vor dem Fix rot war, deckt einen Merge außerhalb des Panels ab
  - evidence: Review: the test 'shows a run merged outside the panel without a merge action' in test/plugin-worker/runs.test.ts runs the auto-merge in a temporary git repo. With the merge detection in run-now.ts disabled, it fails with state finished and merge offered.
- [x] `npm run verify` läuft grün
  - evidence: Review: npm run verify passed at 969ece1: editor build, typecheck, biome, 1122 tests in 90 files.
