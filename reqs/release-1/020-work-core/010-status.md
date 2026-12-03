---
type: story
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Status des Baums über die CLI

## Goal
`oxo status --json` zeigt den Baum der Work Items eines Projekts mit delivery und progress als versionierten Contract.

## Context
Changes: `src/logic/work.contract/index.ts`, `src/logic/work/index.ts`, `src/data/work-store.contract/index.ts`, `src/data/work-store.markdown/index.ts`, `src/host/cli/main.ts`, `src/host/cli/status.ts`, `docs/cli-json.md`, `test/cli/status.test.ts`, `test/fixtures/basic/`

Alles neu außer `src/host/cli/main.ts`.

- Gespeicherte Fakten und Ableitung stehen in `docs/domain-model.md`, Abschnitte „Work items“
  und „Derived dimensions“. Diese Story leitet delivery (`open`, `built`, `verified`, `unmet`)
  und progress ab. `approved` wird nur durchgereicht; der Contract nennt `accepted` schon
  (Entscheidung des Nutzers).
- Layout: ID ist der Pfad unter `reqs/` ohne `.md`, Kinder im gleichnamigen Ordner. Der Pfad
  wird erst in `070-work-root` konfigurierbar; bis dahin `reqs/`, aus dem Model abgeleitet oder
  als Vorgabe des Store, nie als Literal außerhalb des Models (`docs/components.md`, „Product name“).
- Unbekannte Frontmatter-Schlüssel bleiben erhalten (Domain Model, „Unknown keys pass through“).
- ADR-0009: `schemaVersion` ist eine ganze Zahl, Start 1. `docs/cli-json.md` fehlt noch, ADR-0009
  verweist schon darauf; es beschreibt die Regel des Hochzählens und jedes Feld von `status`.
- Snapshot-Tests laufen die gebaute CLI über ein Fixture-Projekt (Testentscheidung der Spec).
- Die Ausgabe ohne `--json` ist ein eingerückter Baum, Texte zunächst en; de kommt in
  `080-german-texts`.

## Acceptance criteria
- [x] `oxo status --json` über `test/fixtures/basic` gibt `schemaVersion: 1` und je Item `id`, `type`, `title`, `parent`, `delivery` und progress aus
- [x] Eine Story mit `built` zeigt `built`, mit `verified` und allen Häkchen `verified`, mit `verified` und offenem Kriterium `unmet`
- [x] progress eines Features zählt die Units je delivery und abgehakte von allen Kriterien
- [x] Ein Snapshot-Test schlägt fehl, sobald sich das Schema ändert
- [x] `docs/cli-json.md` beschreibt `schemaVersion`, die Regel zum Hochzählen und jedes Feld von `status`
- [x] Ohne `--json` erscheint der Baum eingerückt mit delivery je Unit
- [x] `npm run verify` und `cocos-ts src` laufen grün
