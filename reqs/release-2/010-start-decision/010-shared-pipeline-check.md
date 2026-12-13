---
type: story
refs: [ADR-0008, ADR-0009]
---
# Pipeline-Schritte in Vorabprüfung und Run-Start gleich bewerten

## Goal
Wer einen Run zusammenstellt, erfährt schon in der Vorabprüfung, ob die Pipeline eine ausführbare Schrittfolge hat.

## Context
Changes: `src/logic/pipeline/plan.ts`, `src/logic/pipeline/index.ts`, `src/logic/pipeline.contract/index.ts`, `src/host/plugin-worker/compose.ts`, `test/plugin-worker/runs.test.ts`, `test/logic/run-start.test.ts`.

Design: deliberately without design. Der Dialog nutzt seine bestehende Anzeige für eine ungültige Pipeline.

`checkPipeline` meldet eine Pipeline mit einem unabhängigen Build- und Verify-Paar und zwei weiteren Schritten, die voneinander abhängen, als gültig. `stepsInDepOrder` lehnt dieselbe Pipeline beim Start wegen des Zyklus ab. Der Dialog verwendet das Feld `first` für den Schritt, der in seiner Schrittauswahl für alle Items gesetzt ist. `Runs.start` wendet zusätzlich den gewählten Review-Modus und die Schrittauswahl pro Item an.

## Acceptance criteria
- [ ] Dieselbe Pipeline mit einem Build- und Verify-Paar und zwei zyklisch voneinander abhängigen Schritten wird in `runs.check` und beim Run-Start abgelehnt. Beide Antworten nennen den Zyklus und die beteiligten Schritte.
- [ ] Der Start lehnt den Zyklus ab, bevor ein Worktree, Tasks oder ein Review-Eintrag angelegt werden.
- [ ] Pipeline-Modul, Vorabprüfung und Start verwenden dieselbe Ableitung der Abhängigkeitsreihenfolge. Bei einer gültigen Pipeline mit mehreren Schritten ohne Abhängigkeiten entscheidet ihre Reihenfolge in der Datei, welcher davon zuerst steht.
- [ ] Ein gültiger Run mit Review oder nur mit Build-Schritten plant weiterhin die fürs jeweilige Item vorgesehenen Schritte und löst Abhängigkeiten über ausgelassene Schritte wie bisher auf.
- [ ] `npm run verify` läuft grün.
