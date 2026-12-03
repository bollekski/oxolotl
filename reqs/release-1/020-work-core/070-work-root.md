---
type: story
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Pfad des Work Store aus oxolotl.yaml

## Goal
Ein Projekt legt in `oxolotl.yaml` fest, wo seine Work Items liegen, und alle Befehle lesen dort.

## Context
Changes: `src/data/project-settings.contract/index.ts`, `src/data/project-settings.yaml/index.ts`, `src/data/project-settings.yaml/settings.test.ts`, `src/host/cli/main.ts`, `test/cli/status.test.ts`, `test/fixtures/custom-root/`, `package.json`

- Entscheidung des Nutzers: Schlüssel `work` in `oxolotl.yaml`, Vorgabe `reqs/`.
- `docs/components.md` („Project settings“): `oxolotl.yaml` im Projektwurzelverzeichnis ist die ProjectContext; Name aus
  `contextFile` des Models. Diese Story liest nur `work`; `language`, `verify`, `principles`
  und die Pipelines folgen in `release-1/040-story-run/020-pipeline-settings`.
- Projektwurzel ist das Git-Repository um das Arbeitsverzeichnis.
- Ein YAML-Parser ist eine Abhängigkeit der Implementierung, nie des Contracts (`cocos`).

## Acceptance criteria
- [x] Ohne `oxolotl.yaml` lesen alle Befehle `reqs/`
- [x] Mit `work: plan/` lesen alle Befehle `plan/`
- [x] Eine ungültige `oxolotl.yaml` endet mit Exit 1 und nennt Datei und Fehler
- [x] Aus einem Unterordner gestartet, findet die CLI die Projektwurzel
- [x] `npm run verify` und `cocos-ts src` laufen grün
