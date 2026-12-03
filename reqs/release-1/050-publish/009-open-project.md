---
type: story
blocked_by: [release-1/050-publish/0085-axolotl-flow, release-1/050-publish/006-spike-orca-runtime]
built: 8331287461a5fad672496dea9a3abefc397774cf
---
# Projekt mit einer Aktion öffnen

## Goal
Ein Nutzer öffnet oxolotl in einem Projekt ohne `.oxolotl/plugin.oxo` mit einer Aktion in Orca: Das Plugin legt die Markerdatei an und zeigt den Editor.

## Context
Changes: `orca-plugin.json`, `src/host/plugin-worker/open-command.ts`, `src/host/editor-marker/`, `test/plugin-worker/open-command.test.ts`, `docs/components.md`

Design: bewusst ohne Entwurf. Es entsteht keine neue Ansicht, die Aktion öffnet den bestehenden Editor.

- Ein Klick auf „oxolotl“ in Orcas Statusleiste öffnet den Editor. `docs/orca-facts.md` beschreibt die Aktion unter „Status bar“.
- Der Name der Markerdatei ist `editorMarker` aus `src/cross-cutting/product.model/`. `editor.open` nimmt einen Pfad relativ zum Workspace (`docs/orca-facts.md`).
- Ohne `.oxolotl/oxolotl.json` bietet der Editor den Einstieg „Start setup“ an.

## Acceptance criteria
- [x] In einem Git-Projekt ohne Markerdatei öffnet eine Aktion in Orca den Editor von oxolotl und legt `.oxolotl/plugin.oxo` an
  - evidence: test/plugin-worker/open-command.test.ts prüft, dass der Statusleistenbefehl den fehlenden Marker leer anlegt und editor.open mit dessen Workspace-Pfad aufruft.
- [x] Liegt die Markerdatei schon da, öffnet dieselbe Aktion den Editor und ändert keine Datei
  - evidence: test/plugin-worker/open-command.test.ts prüft, dass der Befehl denselben Marker öffnet und seinen Inhalt erhält.
- [x] Ohne `.oxolotl/oxolotl.json` und ohne `reqs/` zeigt der Editor den Einstieg ins Setup
  - evidence: test/plugin-worker/work.test.ts prüft kind: not-set-up im frischen Ordner. src/host/plugin-ui/editor.ts zeigt dafür Start setup.
- [x] Der Nutzer hat den aktuellen Ablauf zum Abschluss freigegeben
  - evidence: Explizite Freigabe des Nutzers am 2026-12-03 für den beschriebenen aktuellen Ablauf.
- [x] `npm run verify` läuft grün
  - evidence: npm run verify auf 3ac6398: 90 Testdateien, 1.116 Tests, Typecheck und Biome grün.

## Addendum

`daa77fd` hat die Öffnungsaktion mit `.oxolotl/plugin.oxo` umgesetzt. Seit `8331287` zeigt ein frisches Projekt den Setup-Einstieg. Am 2026-12-03 hat der Nutzer den Abschluss für diesen Stand freigegeben. Die Belege stammen aus dem Code und den automatisierten Tests.
