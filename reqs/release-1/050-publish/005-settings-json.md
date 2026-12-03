---
type: story
review: required
built: 2bb6062dc52aa6cc8a4ebf066e85265008abe621
verified: ede965686a5a0c9e7ab10417a54a35d2a2905c7a verifier
---
# Projekteinstellungen als JSON

## Goal
oxolotl liest `oxolotl.json` und `.oxolotl/pipelines/<name>.json` ohne Paketabhängigkeit, so dass das aus Git installierte Plugin ohne `node_modules` läuft.

## Context
Changes: `src/data/project-settings.json/` (heute `src/data/project-settings.yaml/`), `src/host/plugin-worker/main.ts`, `src/host/plugin-worker/watch.ts`, `src/host/cli/check.ts`, `package.json`, `docs/components.md`, `docs/cli-json.md`, `skills/oxolotl/SKILL.md`, `test/data/project-settings.test.ts`, `test/` (Fixtures `oxolotl.yaml`)

- Grund: Ein aus Git installiertes Plugin hat kein `node_modules` (`docs/orca-facts.md`), der Worker importiert über `createYamlProjectSettings` das Paket `yaml` (`src/data/project-settings.yaml/file.ts`, `parse`). Entscheidung des Nutzers am 2026-11-25: JSON statt YAML, statt den Worker zu bündeln.
- `JSON.parse` ersetzt `parse` aus `yaml`. Kommentare und mehrzeiliger Text entfallen; ein Brief steht als JSON-String mit `\n`.
- Die Implementierung trägt die Marke im Ordnernamen: `project-settings.yaml` wird `project-settings.json`, `createYamlProjectSettings` wird `createJsonProjectSettings`. Der Contract `project-settings.contract` bleibt.
- Kein Übergang: oxolotl ist unveröffentlicht, eine `oxolotl.yaml` wird nicht mehr gelesen.
- `rg -l "oxolotl\.yaml|pipelines/.*\.yaml"` findet jede Stelle, die den alten Namen nennt.

## Acceptance criteria
- [x] `oxolotl.json` mit `work`, `language`, `verify` und `principles` liefert dieselben Einstellungen wie zuvor `oxolotl.yaml`
  - evidence: `src/data/project-settings.json/context.ts` liest `work`, `language`, `verify`, `principles` per `JSON.parse`; `test/data/project-settings.test.ts`, `test/cli/work-root.test.ts` und die Fixtures `test/fixtures/*/oxolotl.json` grün
- [x] `.oxolotl/pipelines/<name>.json` definiert eine Pipeline; ohne Datei gilt die eingebaute Pipeline `default`
  - evidence: `src/data/project-settings.json/pipeline.ts` liest `${pipelinesDir}<name>.json`; `test/data/project-settings.test.ts` liest `.oxolotl/pipelines/default.json`, "has the default context and no pipeline", `test/logic/pipeline.test.ts` grün
- [x] Eine Datei mit ungültigem JSON meldet Pfad und Grund und nennt als nächsten Schritt, die Datei zu reparieren
  - evidence: `file.ts` `parseMapping` wirft `<path>: invalid JSON: <reason>. Fix the file.`; Test "names the path and the reason of invalid JSON and asks to fix the file" grün
- [x] Der Worker beobachtet `oxolotl.json` und die Pipeline-Dateien `*.json`
  - evidence: `src/host/plugin-worker/main.ts` `settingsOf` mit `contextFile` und `pipelinesDir`/`*.json`, `watch.ts` beobachtet die Settings-Ordner; `test/plugin-worker/watch.test.ts` "tells of a change to oxolotl.json", Pipeline-Datei und "ignores other files" grün
- [x] `package.json` hat keine Einträge unter `dependencies`
  - evidence: `package.json` hat nur `devDependencies`
- [x] `rg -l "oxolotl\.yaml|from \"yaml\"" src docs skills test` findet nichts
  - evidence: `rg -l` liefert keine Treffer (Exit 1)
- [x] `npm run verify` läuft grün
  - evidence: typecheck, biome und vitest: 60 Dateien, 771 Tests grün
