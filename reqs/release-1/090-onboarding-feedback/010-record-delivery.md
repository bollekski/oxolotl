---
type: story
built: 3ac63986debe23e2eea8388f5302de82accb9139
---
# Lieferung der Onboarding-Rückmeldungen festhalten

## Goal
Die umgesetzten Rückmeldungen zum Onboarding, zur Navigation und zu den Release-Vorbereitungen sind im Work Store mit ihren Nachweisen erfasst.

## Context
Design: deliberately without design. Diese Story belegt die per Override bereits gelieferten Änderungen. Sie ändert keine Ansicht.

Die Veröffentlichung selbst läuft über `release-1/050-publish`.

## Acceptance criteria
- [x] Setup bietet die Wahl eines Skillsets an. Erneutes Setup erhält bestehende Entscheidungen und aktualisiert die mitgelieferten Skills über `oxo init`. `AGENTS.md` erhält den verwalteten Block und der Zeiger für Claude wird bei Bedarf geschrieben.
  - evidence: 00afb11, 0e59af0 und 33d56f5. skills/setup/SKILL.md beschreibt Wahl und Wiederholung. test/cli/init.test.ts und test/cli/skillsets.test.ts prüfen Skill-Installation und Agentenanweisungen.
- [x] Der North Star hält den ursprünglichen Auftrag fest. Stufen lassen sich erneut öffnen, zeigen die nächsten Schritte und bieten nach der letzten Stufe den Schnitt des ersten Epics an.
  - evidence: 00afb11. skills/stage-north-star/SKILL.md hält den Wortlaut fest. skills/setup/next-step.md dokumentiert Wiederaufnahme, Session-Wahl und den Epic-Schnitt über das zugeordnete Skillset.
- [x] Factory, Architektur und Stack legen Optionen zur Wahl vor. Die eigene Stufe für Regelpakete schreibt die Auswahl. North Star und Architektur greifen vorhandene Projektdokumentation auf.
  - evidence: 00afb11. Skills stage-factory, stage-architecture und stage-stack legen Optionen vor. stage-rules schreibt die gewählten Pakete. stage-north-star und stage-architecture lesen bestehende Projektdokumentation.
- [x] Start nennt Session, Run, Override und Stufe. Die Kopfzeile hält Pfad und Aktionen an fester Stelle. Die Maus navigiert im Kartenverlauf. Der Zurück-Knopf erscheint in der schmalen Leseansicht des Runs.
  - evidence: d35ad74 und bfe5c15 mit test/plugin-ui/editor-head.test.ts und test/plugin-ui/map-selection-history.test.ts. src/host/plugin-ui/runs/css.ts begrenzt den Zurück-Knopf in der Leseansicht auf höchstens 700 CSS-Pixel.
- [x] README und Version kennzeichnen das frühe Release. CI und CONTRIBUTING nennen die Prüfungen. Das Changelog und `oxo check` dokumentieren die Schema-Migration. Die Bereinigung vor dem öffentlichen Commit bleibt in der Veröffentlichungs-Story erfasst.
  - evidence: 9f82ab1, 857156e und f31bb96. README.md, .github/workflows/verify.yml, CONTRIBUTING.md und CHANGELOG.md liegen vor. test/cli/check.test.ts prüft den Migrationshinweis. 015-fresh-root-commit hält die noch offene Bereinigung fest.
- [x] `npm run verify` läuft grün.
  - evidence: npm run verify auf 3ac6398: 90 Testdateien, 1.116 Tests, Typecheck und Biome grün.
