---
type: story
blocked_by: [release-1/040-story-run/020-pipeline-settings]
built: a1e045ad07df28e2909c7f7d1defa65f6c6b583e
---
# Rollen einer Pipeline im Editor bearbeiten

## Goal
Wer eine Pipeline anpasst, wählt Agent, Model und Effort jeder Rolle im Editor, statt die Pipeline-Datei von Hand zu schreiben.

## Context
Changes: `src/logic/runner.contract/index.ts`, `src/logic/runner.orca/index.ts`, `src/data/project-settings.contract/index.ts`, `src/data/project-settings.json/pipeline-write.ts`, `src/logic/pipeline.contract/index.ts`, `src/logic/pipeline/index.ts`, `src/host/plugin-worker.contract/pipelines.ts`, `src/host/plugin-worker/pipelines-handlers.ts`, `src/host/plugin-ui/pipelines/`, `src/host/plugin-ui/editor.ts`

Design: deliberately without design. Entscheidung des Nutzers (2026-11-30): Der Editor wird schnell gebraucht; die Seite folgt dem Stil des Dialogs „Start“.

- Model und Effort sind Comboboxen: Vorschläge plus Freitext.
- Die Vorschläge kommen zunächst aus einer festen Liste je Agent im Runner, gefiltert auf die installierten Agenten (Entscheidung des Nutzers). Erster Adapter: `runner.orca`.
- Ein Agent, dessen Model-IDs die Stufe tragen (agy), hat keinen Effort; sein Effort-Feld ist ausgegraut.

## Acceptance criteria
- [x] Der Editor hat neben Karte, Liste und Läufe eine Seite „Pipelines“, die jede Pipeline des Projekts zur Wahl stellt
- [x] Je Rolle wählt die Seite den Agenten aus den installierten Agenten oder die Vorgabe des Runners
- [x] Model und Effort sind Comboboxen mit den Vorschlägen des Runners für den Agenten der Rolle; Freitext bleibt möglich
- [x] Für agy ist das Effort-Feld ausgegraut
- [x] Ein Agentenwechsel leert Model und Effort der Rolle
- [x] Speichern schreibt die Rollen in die Pipeline-Datei; die eingebaute Pipeline bekommt eine Datei ihres Namens
- [x] Ein Effort ohne Model sperrt das Speichern mit Hinweis
- [x] Eine unbrauchbare Pipeline zeigt ihren Fehler statt der Rollen
- [x] `npm run verify` läuft grün
  - evidence: npm run verify auf 3ac6398: 90 Testdateien, 1.116 Tests, Typecheck und Biome grün.

## Addendum

`a1e045a` hat den Rollen-Editor geliefert. Seit `0403d4b` bearbeitet dieselbe Seite den Coordinator und die Schritte. Das Projekt-Setup schreibt seit `69b4c99` die Standardpipeline als Datei. Die Kriterien oben halten die ursprüngliche Lieferung fest. Der aktuelle Stand und die Klickschritte stehen in `docs/live-check/main.md` unter „Page Pipelines“.
