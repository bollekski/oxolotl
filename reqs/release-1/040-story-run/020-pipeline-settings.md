---
type: story
blocked_by: [release-1/020-work-core/030-check-structure, release-1/020-work-core/070-work-root]
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Pipelines und ProjectContext lesen

## Goal
oxolotl liest `language`, `verify` und `principles` aus `oxolotl.yaml` und Pipelines aus `.oxolotl/pipelines/`, und `check` lehnt eine Pipeline ab, in der der Verifier der Builder ist.

## Context
Changes: `src/data/project-settings.contract/index.ts`, `src/data/project-settings.yaml/index.ts`, `src/data/project-settings.yaml/pipeline.test.ts`, `src/logic/pipeline.contract/index.ts`, `src/logic/pipeline/index.ts`, `src/logic/pipeline/validate.test.ts`, `src/host/cli/main.ts`, `test/cli/check.test.ts`, `test/fixtures/pipelines/`

- `docs/components.md` („Project settings“): `roles` (je Rolle `agent`, `model`, `effort`), `steps` (`id`, `role`, Brief-Vorlage,
  `deps`), Fix-Runden bei `unmet`. Ohne Datei gilt die eingebaute Pipeline: build, dann verify.
- Entscheidungen des Nutzers: Rolle `coordinator` wie die übrigen, Vorgabe claude; Verifier ist
  Builder heißt gleiche Rolle; die Zahl der Fix-Runden steht in der Pipeline. Eingebaute Grenze
  2 (Spec, eigene Entscheidung).
- `language`, `verify`, `principles` aus `oxolotl.yaml`; Name und Ordner aus dem Model
  (`docs/components.md`, „Product name“).
- Ob eine Pipeline gültig ist, entscheidet Logic, nicht Data.

## Acceptance criteria
- [x] Ohne Pipeline-Datei liefert oxolotl die eingebaute Pipeline mit Rollen `builder`, `verifier`, `coordinator` und Fix-Grenze 2
- [x] Eine Datei unter `.oxolotl/pipelines/<name>.yaml` ersetzt sie unter ihrem Namen
- [x] `check` meldet einen Fehler, wenn ein verify-Step die Rolle eines build- oder fix-Steps trägt
- [x] `check` meldet unbekannte Rollen und unbekannte `deps` in Steps
- [x] `language`, `verify` und `principles` aus `oxolotl.yaml` sind über den Contract lesbar
- [x] `npm run verify` läuft grün

## Addendum

2026-11-24: Die eingebaute Pipeline nennt keinen Agenten (`AGENTS.md`, „Technology neutrality“).
Eine Rolle ohne `agent` bekommt den Vorgabe-Agenten des Runners; `runner.orca` setzt claude, wie
der Nutzer entschieden hat (`docs/components.md`, „Agent adapter“).

2026-11-24: Umsetzung weicht vom Kontext ab. Tests liegen unter `test/` (`AGENTS.md`, „Gates“), nicht neben dem Code. Ein Step trägt `kind` (`build` oder `verify`), weil die Rollenprüfung build- und verify-Steps unterscheiden muss; der fix-Step steht als eigener Abschnitt `fix` mit `role`, `brief` und `rounds` in der Pipeline, weil ein Lauf ihn erst nach `unmet` anlegt. Die eingebaute Pipeline heißt `default`; eine Datei `default.yaml` ersetzt sie. `docs/components.md` („Project settings“) nennt das Format.

2026-11-24 (Review): `check` meldet zusätzlich `missing-coordinator`, wenn eine Pipeline die Rolle `coordinator` nicht deklariert (Feature-Spec: „Die Pipeline nennt eine Rolle `coordinator` wie die übrigen“), und `duplicate-step` für eine Step-ID, die mehrere Steps tragen, weil `deps` Steps über die ID nennt. Zyklen in `deps` prüft `check` noch nicht.
