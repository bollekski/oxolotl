---
type: bug
blocked_by: [release-1/040-story-run/110-brief-module]
built: eb74bdd363e0d88bea3925eadff81d25ab63c2e7
review: required
verified: eb74bdd363e0d88bea3925eadff81d25ab63c2e7 claude
---
# Builder erfasst bei unklarem Sollverhalten einen Build ohne Änderung

## Observed
Der Bug `release-1/030-map/bugs/guest-stars-look-odd` nennt unter Expected eine offene Frage. Der Builder ließ am 2026-11-30 die Gates ohne Änderung laufen, hakte ein Kriterium ab, erfasste den Build und meldete Erfolg. Der Build-Brief schreibt vor: „When you cannot meet a criterion or finish a part of the work, commit what you have, record the build all the same … Report the task as succeeded once the build is recorded.“ Eine Rückfrage kennt er nicht.

## Expected
Ist das Sollverhalten unklar und klärt der Repo-Kontext es nicht, fragt der Builder und wartet auf die Antwort. Die Regel für unvollständige Arbeit greift erst danach. Der Brief nennt beides in dieser Reihenfolge, für jeden Agenten, den ein Runner startet.

## Reproduction
1. Ein Bug, dessen Expected eine offene Frage ist, läuft im Build-Schritt.
2. Der Builder findet im Repo keine Antwort auf die Frage.
3. Er erfasst den Build ohne Code-Änderung und meldet Erfolg.

## Out of scope
Wie die Frage den Menschen außerhalb des Terminals erreicht: Feature `run-questions`. Fix-Runden ohne Code-Änderung: Bug `release-1/040-story-run/bugs/fix-round-without-change`.

## Context
Wartet auf Story `release-1/040-story-run/110-brief-module`: Sie zieht die Briefs aus `plan.ts` in `brief.ts`, und beide ändern dieselben Zeilen.

Changes: `src/logic/pipeline/brief.ts` (`buildFinish`), `test/logic/run-start.test.ts` und `test/logic/run-advance.test.ts`.

Befunde aus der Prüfung des Schnitts von `plan.ts` (Todo `todos/src-logic-pipeline-plan-ts-mit-skill-codebase-design-pruefen`):
- Die Rückfrage gehört in `buildFinish()`, vor die Zeile „When you cannot meet a criterion …“. `buildFinish()` schließt die Briefs von Build- und Fix-Schritten ab. Der Fix-Builder fragt also auch, wenn ein Befund das Sollverhalten offen lässt; ein Test auf den Fix-Brief belegt das mit.
- Build und Verify teilen nur die Lesezeile (`readLine`) und die Befehle (`show`, `criterion`). `verifyFinish()` bleibt unberührt.
- `briefOf()` rendert jeden Brief: Run (`plannedSteps`), Fix-Runde (`fixRound` in `advance.ts`) und Einzel-Session (`stepPrompts` in `sessions.ts`). Eine Änderung in `buildFinish()` erreicht damit jeden Agenten, den ein Runner startet.
- Bei einer Story oder einem Bug füllt `{story}` nur die Kriterien ein. Observed und Expected liest der Builder über `show`. Die Rückfrage verweist deshalb auf den Text des Items, nicht auf den Brief.
- Der Coordinator-Brief fragt bei `limit_reached` schon mit „Ask the user in this terminal … and wait for the answer“ (`coordinator-brief.ts`). Die Rückfrage des Builders nimmt denselben Wortlaut, damit das Feature `run-questions` beide Stellen zusammen ersetzt. Eine eigene Naht für den Kanal lohnt erst mit einem zweiten Kanal.

## Acceptance criteria
- [x] Der Build-Brief stellt die Rückfrage bei unklarem Sollverhalten vor die Regel für unvollständige Arbeit. Ein Test auf den Brief belegt Wortlaut und Reihenfolge.
  - evidence: brief.ts:87 stellt die Rückfrage als erste Zeile in buildFinish(), vor "Record the build" und "When you cannot meet a criterion"; Wortlaut wie coordinator-brief.ts:111. run-start.test.ts:337 prüft erste Zeile und Folge, run-advance.test.ts:205 die Rückfrage im Fix-Brief. verifyFinish() unverändert.
- [x] Ein Regressionstest für den Brief war vor dem Fix rot.
  - evidence: Reviewer-Lauf: Tests aus 4be95d7 auf e28fb63 ausgeführt: 2 failed | 71 passed, beide neuen Tests rot.
- [x] `npm run verify` läuft grün.
  - evidence: npm run verify auf 06ae0ba (enthält eb74bdd): tsc, biome und 891 von 891 Tests grün.
