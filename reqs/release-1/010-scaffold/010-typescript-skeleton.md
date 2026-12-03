---
type: story
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# TypeScript-Gerüst nach cocos

## Goal
Das Repo baut, lintet und testet mit `npm run verify`, und `cocos-ts src` erkennt seine erste Komponente ohne Befund.

## Context
Changes: `package.json`, `package-lock.json`, `tsconfig.json`, `biome.json`, `vitest.config.ts`, `src/cross-cutting/product.model/index.ts`, `src/cross-cutting/product.model/product.test.ts`, `src/host/cli/main.ts`, `CLAUDE.md`, `.gitignore`

Erste Story des Epics. Alle Dateien sind neu.

- Werkzeuge nach Entscheidung des Nutzers: npm, vitest, biome, Node 24 (`engines`), weil der
  Plugin-Worker auf Node 24 läuft (`docs/orca-facts.md`, Abschnitt „Plugin worker“).
- Ablage nach der TypeScript-Abbildung des Skills `cocos`: `src/<schicht>/<name>.contract/` und
  `src/<schicht>/<name>[.<technik>]/`, je Einheit ein Ordner mit `index.ts`, Schichtordner
  `host`, `logic`, `data`, `cross-cutting`. Lies die Abbildung, bevor du schreibst, und lauf
  `cocos-ts src` vorher wie einen roten Test.
- `cross-cutting/product.model` exportiert nach `docs/components.md` („Product name“) `name`, `cliName`, `contextFile`,
  `configDir` und `pluginId`. Ein Model referenziert nichts.
- `bin` in `package.json` zeigt auf den gebauten Einstieg der CLI; der Einstieg ist die
  Kompositionswurzel der CLI (ADR-0008) und tut in dieser Story nichts außer zu starten.
- `CLAUDE.md` des Repos nennt die Gates `npm run verify` und `cocos-ts src`. `cocos-ts` steht
  nicht in `npm run verify`, weil Beitragende es nicht haben (Spec, eigene Entscheidung).

## Acceptance criteria
- [x] `npm run verify` führt Typprüfung, biome und vitest aus und bricht bei einem Fehler in einem davon mit Exit ungleich 0 ab
- [x] Ein Test liest aus `product.model` die fünf Werte aus `docs/components.md` („Product name“)
- [x] `npm run build` erzeugt den Einstieg, den `bin` nennt, und `node` darauf endet mit Exit 0
- [x] `CLAUDE.md` nennt beide Gates
- [x] `cocos-ts src` meldet 0 Befunde
- [x] `npm ci && npm run verify` läuft grün

## Addendum

Der Model-Test liegt unter `test/product.model.test.ts`, nicht wie in `Changes:` geschätzt in
`src/cross-cutting/product.model/`: `cocos-ts` zählt jede Datei im Model-Ordner zum Model und
meldet den Import von `vitest` als Paket im Model. `CLAUDE.md` hält das fest. Gebaut wird mit
`tsconfig.build.json`, `tsconfig.json` prüft nur Typen. `pluginId` ist `oxolotl`, weil
`docs/components.md` keinen Wert nennt; Story `030-name-tests` legt das Manifest damit an.
