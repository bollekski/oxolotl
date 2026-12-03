---
type: story
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# check löst refs gegen Dokumente und Entscheidungen auf

## Goal
`oxo check` meldet jede `refs`-Angabe, die auf kein Dokument und keine Entscheidung zeigt.

## Context
Changes: `src/data/document-store.contract/index.ts`, `src/data/document-store.markdown/index.ts`, `src/data/document-store.markdown/document-store.test.ts`, `src/logic/work/check.ts`, `src/host/cli/main.ts`, `test/cli/check.test.ts`, `test/fixtures/broken/`

- Epic `release-1` und `docs/components.md`: Der Document Store löst in Release 1 nur auf, damit `check` `refs` prüfen und ein
  Brief sie einbinden kann. Keine Suche.
- `docs/domain-model.md`, Abschnitte „Documents“ und „Decisions“: Dokumente unter `docs/`,
  Entscheidungen als `docs/adr/NNNN-slug.md`; ein H1 und ein Absatz sind eine gültige
  Entscheidung.
- Die Form einer `refs`-Angabe (Pfad, ADR-Nummer) legt diese Story fest; nenn sie in
  `docs/cli-json.md` nur, wenn sie in einer Ausgabe erscheint.

## Acceptance criteria
- [x] Eine `refs`-Angabe auf ein vorhandenes Dokument oder eine vorhandene Entscheidung erzeugt keinen Befund
- [x] Eine `refs`-Angabe ohne Ziel ist ein Fehler mit Datei und Angabe
- [x] Der Document Store liefert zu einer Angabe Titel und Inhalt des Ziels
- [x] `npm run verify` und `cocos-ts src` laufen grün
