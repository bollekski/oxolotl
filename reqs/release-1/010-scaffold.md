---
type: feature
---
# Gerüst

## Goal
Das Repo baut, testet und prüft seine Architektur mit einem Befehl, bevor die erste Fachlogik entsteht.

## Spec

Geschrieben am 2026-11-23 nach fünf Fragerunden und der Abnahme durch den Nutzer. Grundlage:
ADR-0007, ADR-0008, ADR-0009, `docs/components.md` („Product name“) und der Skill `cocos` (Abbildung TypeScript, Gate
`cocos-ts`).

### Problem

Das Repo enthält nur Dokumente. ADR-0008 und `docs/components.md` („Product name“) verlangen einen Architektur-Test, ADR-0007
TypeScript auf Node, und das Auftragspapier verlangt saubere UI, ohne dass eine Regel dafür
existiert. Jede Fachstory müsste diese Gates sonst nebenbei bauen.

### Lösung

Ein npm-Paket in TypeScript mit Komponenten nach cocos unter `src/<schicht>/<name>.contract` und
`src/<schicht>/<name>[.<technik>]`. Ein Befehl führt alle Gates aus. Der Architektur-Test prüft
Schichten, Seitenreferenzen und den Produktnamen. Eine Regel und ein ADR legen fest, wie
oxolotl seine Oberfläche baut.

### Anforderungen

- `npm ci && npm run verify` läuft auf frischem Checkout grün: Typprüfung, biome, vitest.
- Die Projektregel nennt die Gates: `npm run verify` und `cocos-ts src`. `cocos-ts src` meldet 0 Befunde.
- Der Architektur-Test schlägt fehl bei einer Referenz aufwärts, bei einer Implementierung, die außerhalb einer Kompositionswurzel im Host importiert wird, und bei Seitenreferenzen, die einen Zyklus bilden. Seitenreferenzen ohne Zyklus sind in jeder Schicht erlaubt; der Test nennt die Regel mit dem Grund aus ADR-0008.
- `cross-cutting/product.model` exportiert `name`, `cliName`, `contextFile`, `configDir` und `pluginId`.
- Der Architektur-Test schlägt fehl, sobald der Name oder einer der abgeleiteten Pfade außerhalb von `cross-cutting/product.model` als Literal in `src/` steht.
- Ein Test vergleicht `package.json` (Name, `bin`) und das Orca-Plugin-Manifest (`id`) mit dem Model.
- `.claude/rules/ui.md` gilt für jede Oberfläche von oxolotl; ein ADR hält fest, wie Entwürfe entstehen und ob sie als Artboards über Claude Artifacts kommen.

### Entscheidungen des Nutzers

- npm, vitest, biome, Node 24 (wie der Plugin-Worker).
- Seitenreferenzen sind generell erlaubt, nur nicht gegenseitig (Nachtrag 2026-11-23).
- Das Gerüst nach cocos ist die erste Story des Epics.
- Das UI-Regelwerk entsteht im Gerüst, geerntet aus der UI-Regel des Vorgängers:
  Texte en und de in Modulen, vier Zustände je Ansicht, Farben aus Orcas Theme, Tastatur nach
  WCAG 2.2 AA, Bildkontrolle hell und dunkel. Dazu gehört die Prüfung, wie weit Artboards über
  Claude Artifacts genutzt werden; der Nutzer schätzt die so entstandenen Entwürfe.

### Eigene Entscheidungen

- `cocos-ts` steht nicht in `npm run verify`: Beitragende haben es nicht. Was es prüft,
  deckt der Architektur-Test im Repo für alle ab; `cocos-ts` bleibt Gate der Projektregel.
- Das Manifest entsteht minimal im Gerüst, damit der Namens-Test es von Anfang an prüft; das
  Feature Karte erweitert es.

### Testentscheidungen

- Architektur- und Namens-Test lesen die Importe und Literale unter `src/`. Je verbotener Fall
  gibt es eine Fixture, an der der Test rot wird.

### Nicht im Umfang

- Fachlogik, CLI-Befehle außer dem leeren Einstieg, Plugin-Worker und Panels.

## State

- `package.json`: npm-Paket `oxolotl`, Node >=24, `bin.oxo` = `dist/host/cli/main.js`; Skripte `verify` (typecheck, biome, vitest), `build` (`tsconfig.build.json` nach `dist/`). biome prüft nur `src/`, `test/` und Root-`*.json`/`*.ts`.
- `orca-plugin.json`: minimales Manifest (`manifestVersion` 2, `execution: data`, `id`/`name` `oxolotl`, `engines.orca >=1.4.246`); `orca plugin validate .` prüft es.
- `src/cross-cutting/product.model/index.ts`: `name`, `cliName`, `contextFile`, `configDir` (`.oxolotl/`), `pluginId` (`oxolotl`). `src/host/cli/main.ts`: leere Kompositionswurzel der CLI.
- `test/architecture/imports.ts`: `findViolations(sourceDir)` meldet Verstöße gegen ADR-0008; exportiert `listSourceFiles`, `display`.
- `test/architecture/product-name.ts`: `findNameLiterals(sourceDir)`, `checkPackage`, `checkManifest` gegen das Model.
- `test/architecture/layers.test.ts`, `name.test.ts`: prüfen `src/`, Wurzel-JSON und je Fall eine Fixture unter `test/architecture/fixtures/<fall>/`. Tests liegen unter `test/`, sonst meldet `cocos-ts` den `vitest`-Import.
- `.claude/rules/ui.md` (`paths: src/host/plugin-ui/**`): Texte in `src/host/plugin-ui/texts/{en,de}.ts`, vier Zustände je Ansicht als `.check.ts`-Szenario, Farben über `tone` bzw. `var(--orca-*)`, Tastatur WCAG 2.2 AA, Bildkontrolle `orca plugin shot . --panel <id> --scenario <name> --theme light|dark`.
- `.claude/rules/ui-drafts.md` (`paths: reqs/**/*.md`): Design-Zeile je UI-Story; der Nutzer legt die Entwürfe unter `docs/designs/<story-id>/` ab. ADR-0016 ist am 2026-11-24 entfallen.
- `AGENTS.md` nennt das Gate `npm run verify`; der Architektur-Test deckt ab, was `cocos-ts` prüfte.
