---
type: story
built: e28fb63c24d819a858117a3ccd98dfe74e15c5c1
review: required
verified: f215e596df01e602706e5b9cf1640eaa137f42c4 claude
---
# Briefs der Schritte in einem eigenen Modul rendern

## Goal
Wer den Text eines Briefs ändert, findet ihn in einem Modul, das nur Briefs rendert. Reihenfolge der Schritte und Plan eines Runs bleiben davon unberührt.

## Context
Changes: `src/logic/pipeline/plan.ts`, neu `src/logic/pipeline/brief.ts`, `src/logic/pipeline/advance.ts`, `src/logic/pipeline/sessions.ts`, `src/logic/pipeline/coordinator-brief.ts`.

Befund aus der Prüfung von `plan.ts` (Todo `todos/src-logic-pipeline-plan-ts-mit-skill-codebase-design-pruefen`): Die Datei hält drei Module mit je eigenem Änderungsgrund. Das sind die Reihenfolge der Schritte (`stepsInDepOrder`, `keptSteps`, `buildStepsOf`, `finalVerifyStep`), der Plan eines Runs (`plannedSteps`, `objectiveOf`) und der Text der Briefs (`briefOf` mit rund 200 Zeilen privater Helfer). `advance.ts` und `sessions.ts` planen nichts und importieren trotzdem `briefOf` aus `plan.ts`. `coordinator-brief.ts` importiert `inLanguage` von dort.

Die Schnittstelle der Briefs ist tief: `briefOf(step, item, context, cli)` und `inLanguage`. Die Helfer (`finishOf`, `buildFinish`, `verifyFinish`, `closing`, Platzhalter) bleiben privat. Reine Strukturänderung: Kein Brief ändert seinen Text.

## Acceptance criteria
- [x] `src/logic/pipeline/brief.ts` rendert die Briefs der Schritte und legt nur `briefOf`, `BriefStep` und `inLanguage` offen. `plan.ts` enthält keinen Brief-Text mehr.
  - evidence: brief.ts exportiert nur BriefStep (:13), briefOf (:21) und inLanguage (:141); plan.ts enthält keinen Brief-Text mehr. Zeilenvergleich von e28fb63: entfernte und hinzugefügte Zeilen sind bis auf Imports identisch.
- [x] `advance.ts`, `sessions.ts` und `coordinator-brief.ts` importieren Briefs aus `brief.ts`, nicht aus `plan.ts`.
  - evidence: advance.ts und sessions.ts importieren briefOf aus ./brief.ts, coordinator-brief.ts importiert inLanguage aus ./brief.ts (git show e28fb63).
- [x] Die Briefs bleiben gleich: Die Tests in `test/logic/run-start.test.ts`, `test/logic/run-advance.test.ts` und `test/logic/session.test.ts` laufen ohne Änderung grün.
  - evidence: git show --stat e28fb63 -- test ist leer: die drei Testdateien bleiben im Story-Commit unverändert; npm run verify grün.
- [x] `npm run verify` läuft grün.
  - evidence: npm run verify auf HEAD f215e59: tsc, biome und 890 von 890 Tests in 71 Dateien grün.
