---
type: story
built: a7d0d9f32a823ac82ac96d1d53c915f069fe0960
review: required
verified: 95751e0b51d3f7a6c689bef4c9508dcc3cd6051b user
---
# Größe, Risiko und Gates lesen, prüfen und zeigen

## Goal
`oxolotl.json` trägt Größe, Risiko und Gates, `check` prüft sie, und `oxo status` zeigt Vorschläge und wirksame Gates.

## Context
Changes: `src/data/project-settings.*`, `src/logic/` (Vorschläge, wirksame Gates), `src/host/cli/`, `docs/cli-json.md`, `docs/size-scale.md`, Fixtures und Snapshot-Tests unter `test/`

Design: bewusst ohne Entwurf, keine Oberfläche.

- Spec: Feature `release-1/085-size-scale`, Abschnitte „Anforderungen“, „Größe“ und „Gates“ ohne `acceptance`, „Testentscheidungen“.

## Acceptance criteria
- [x] `oxo check` meldet einen ungültigen Wert in `size`, `risk` oder `gates` als Fehler
  - evidence: test/cli/scale.test.ts 'reports every invalid setting as an error', snapshot check.scale-invalid.json; verify grün bei 714f4f8
- [x] `oxo check` warnt, wenn der Baum mehr Epics oder Features hat als die Richtwerte der Größe
  - evidence: test/cli/scale.test.ts 'warns when the tree outgrows the guide values of the size': Warnung outgrown-size, Exit 0
- [x] `oxo status` zeigt Größe und Risiko; `status --json` trägt `size`, `risk`, vorgeschlagene Stufen, Factory-Empfehlung, wirksame Gates mit Herkunft und die Wachstumswarnung bei gleicher `schemaVersion`
  - evidence: test/cli/scale.test.ts mit Snapshot status.scaled.json: size, risk, stages, factory, gates mit Herkunft, growth, schemaVersion 2; Textzeile in texts/en.ts:135 und de.ts:48
- [x] Ohne `risk` gelten die Gates von `medium`; `gates` in `oxolotl.json` überschreibt einzelne Gates je Risikostufe, ein `gates` der Pipeline geht vor
  - evidence: src/logic/scale/gates.ts effectiveGates; test/cli/scale.test.ts deckt den Default medium, den Override aus oxolotl.json und den Vorrang der Pipeline ab
- [x] `docs/size-scale.md` nennt je Größe Anker und Richtwerte, die Fragen, die eine Stufe kippen, und die Risikofaktoren
  - evidence: docs/size-scale.md: Anker und Richtwerte je Größe, kippende Fragen, Risikofaktoren, Gate-Tabelle
- [x] `npm run verify` läuft grün
  - evidence: npm run verify am 2026-12-01: 72 Testdateien, 903 Tests grün
