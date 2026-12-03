---
type: story
blocked_by: [release-1/050-publish/005-settings-json]
built: 105b696d2033e3fb1490dd9667279df977e93180
---
# CLI läuft aus den Quellen

## Goal
`src/host/cli/main.ts` läuft direkt aus den Quellen mit einer Laufzeit, die TypeScript ausführt, ohne Build und ohne `node_modules`.

## Context
Changes: `tsconfig.json`, `tsconfig.build.json` und jede Datei unter `src/` und `test/` mit relativem Import (mechanisch: `./x.js` wird `./x.ts`)

- Grund: Das Plugin soll die CLI mitbringen (Nachtrag in der Spec des Features). Node führt `.ts` aus, löst aber `./x.js` nicht auf `x.ts` auf. Orca dagegen löst beim Laden von Worker und Editor beides auf (`docs/orca-facts.md`, „Plugin worker“).
- Die Compiler-Option `rewriteRelativeImportExtensions` schreibt `.ts`-Imports beim Build nach `.js` um. Das Projekt nutzt TypeScript 7 (`package.json`). Prüf, ob es die Option trägt.
- `bin` in `package.json` zeigt weiter auf `dist/`, das npm-Paket braucht den Build.
- Ohne `node_modules` läuft die CLI erst, wenn `005-settings-json` die Abhängigkeit `yaml` entfernt hat.

## Acceptance criteria
- [x] `node src/host/cli/main.ts --version` gibt die Version aus
- [x] In einem Export des Repos ohne `node_modules` (`git archive`) läuft `ELECTRON_RUN_AS_NODE=1 <Orca-Binary> src/host/cli/main.ts check --json` mit Exit 0
- [x] Nach `npm run build` gibt `node dist/host/cli/main.js --version` die Version aus
- [x] `orca plugin check` nimmt das Plugin an
- [x] `npm run verify` läuft grün
