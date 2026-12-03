---
type: story
blocked_by: [release-1/080-setup/010-init]
review: required
built: b0a5f99657c84792b615e360fe2fdfa153fdf271
verified: - micha
---
# Stufen wählen und ihren Stand ableiten

## Goal
Ein Projekt nennt seine Stufen in `oxolotl.json`, und `oxo status` und `oxo next` zeigen, welche erreicht sind und welche als Nächstes dran ist.

## Context
Changes: `src/data/project-settings.*`, `src/logic/work/` oder ein eigenes Modul für Stufen, `src/host/cli/`, `docs/cli-json.md`, `docs/domain-model.md`, Tests unter `test/`

Design: bewusst ohne Entwurf, keine Oberfläche.

- Spec: Feature `release-1/087-project-stages`, Abschnitt „Anforderungen“, mit den Records je Stufe als Vorschlag.
- Dokumente liest der Document Store (`src/data/document-store.*`), Entscheidungen liegen unter `docs/adr/`.

## Acceptance criteria
- [x] `oxo check` meldet einen ungültigen Wert in `stages` als Fehler
  - evidence: test/cli/stages.test.ts prüft Exit 1 und den Fehler invalid-stages für [1, 8], ["2"], 2 und null.
- [x] In einem Fixture-Projekt mit `stages: [1, 2, 4]`, einem Brief und ohne Sizing zeigt `oxo status` Stufe 1 erreicht und 2 und 4 offen; `status --json` trägt `stages` mit `schemaVersion: 3`
  - evidence: test/cli/stages.test.ts prüft mit test/fixtures/stages die drei Textzeilen sowie stages und schemaVersion 3 in status --json.
- [x] `oxo next --json` nennt im selben Projekt Stufe 2 mit ihrem Skill
  - evidence: test/cli/stages.test.ts prüft Stufe 2 mit stage-sizing sowie den Vorrang eines Mappings für stage-2.
- [x] Ohne `stages` zeigen `status` und `next` keine Stufe
  - evidence: test/cli/stages.test.ts prüft leere stages und fehlendes stage in der JSON-Ausgabe, auch wenn size eigene Stufen vorschlägt, sowie Textausgaben ohne Stufenzeile.
- [x] `docs/domain-model.md` nennt die Records je Stufe und den Wert `factory` von `category`
  - evidence: docs/domain-model.md führt die Records in Stages 1 to 6 auf und nennt factory in Decisions als category.
- [x] `npm run verify` läuft grün
  - evidence: npm run verify meldet 77 bestandene Testdateien mit 993 Tests. Typecheck und Biome sind grün.

## Addendum

2026-12-01, Entscheidung des Nutzers: In `oxo status --json` trägt `stages` den Stand der gewählten Stufen. Der Größenvorschlag steht in `proposedStages`. Diese Änderung des JSON-Vertrags hebt `schemaVersion` von 2 auf 3.
