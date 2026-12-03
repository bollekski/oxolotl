---
type: story
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Produktname nur im Model

## Goal
`npm run verify` schlägt fehl, sobald der Produktname außerhalb von `product.model` steht oder `package.json` und Manifest vom Model abweichen.

## Context
Changes: `test/architecture/name.test.ts`, `test/architecture/fixtures/`, `orca-plugin.json`, `package.json`

`docs/components.md` („Product name“): Kein Quelltext in `src/` außer `src/cross-cutting/product.model/` schreibt den Namen
oder einen abgeleiteten Pfad (`oxolotl.yaml`, `.oxolotl/`, die Plugin-ID) als Literal.
`package.json` und das Orca-Plugin-Manifest können das Model nicht importieren; ein Test
vergleicht sie.

- Das Manifest entsteht hier minimal (`id`, `name`, Version), damit der Vergleich von Anfang an
  greift; das Feature `release-1/030-map` erweitert es (Spec `010-scaffold`, eigene
  Entscheidung). Den Dateinamen und die Pflichtfelder des Manifests prüfst du an Orcas
  Plugin-Doku; nenn die Abweichung als `## Addendum`, falls er nicht `orca-plugin.json` ist.

## Acceptance criteria
- [x] Eine Fixture mit dem Namen als Literal außerhalb des Models macht den Test rot und nennt Datei und Zeile
- [x] Weicht `name` oder `bin` in `package.json` vom Model ab, wird der Test rot
- [x] Weicht die `id` des Manifests von `pluginId` ab, wird der Test rot
- [x] `npm run verify` läuft grün

## Addendum

Der Dateiname ist `orca-plugin.json`. Orca 1.4.271 (`orca plugin validate`, Referenz
`orca skills get orca-plugin-authoring --reference manifest`) verlangt über `id`, `name` und
`version` hinaus `manifestVersion` (2 für neue Plugins), `execution` und `engines.orca`. Das
Manifest trägt `execution: data`, weil es noch nichts beiträgt, und `engines.orca >=1.4.246`, ab
dem `publisher` entfallen darf. Das Feature `release-1/030-map` hebt `execution` und
`engines.orca` mit dem Worker an. Der Test vergleicht neben der `id` auch den Anzeigenamen `name`
mit dem Model, weil eine Umbenennung ihn mitändert. `package.json` blieb unverändert, es stimmte
schon mit dem Model überein.
