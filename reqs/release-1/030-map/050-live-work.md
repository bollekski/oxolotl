---
type: story
blocked_by: [release-1/030-map/020-map-field, release-1/020-work-core/070-work-root]
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Karte und Listenbaum folgen dem Work Store

## Goal
Ändert sich eine Datei im Work Store, zeigen Karte und Listenbaum den neuen Stand ohne Neuladen.

## Context
Changes: `src/host/plugin-worker/main.ts`, `src/host/plugin-worker/watch.ts`, `src/host/plugin-ui/editor.ts`, `src/host/plugin-ui/map/`, `src/host/plugin-ui/list.ts`, `orca-plugin.json`, `test/plugin-worker/watch.test.ts`

Design: deliberately without design: die Ansichten ändern sich nicht, nur ihr Inhalt.

- Spec, eigene Entscheidung: Der Worker beobachtet das Verzeichnis des Work Store; `fs.watch` geht im Worker (`docs/orca-facts.md`, „Plugin worker“). Das Verzeichnis kommt aus `work` in `oxolotl.yaml` (`release-1/020-work-core/070-work-root`).
- Fallstrick: Ohne Hook oder Status-Bar-Eintrag beendet Orca den Worker nach 5 Minuten Leerlauf; kein Event meldet, dass der Tab des Editors geschlossen wurde, nur `pagehide` im Frame (`docs/orca-facts.md`).
- Ein Branchwechsel ändert viele Dateien auf einmal.

## Acceptance criteria
- [x] Nach dem Speichern einer Story-Datei zeigen Karte und Listenbaum ihren neuen Titel, ohne dass der Nutzer neu lädt
- [x] Eine neue oder gelöschte Datei erscheint oder verschwindet in beiden Ansichten
- [x] Nach einem Branchwechsel mit vielen geänderten Dateien zeigen beide den Baum des neuen Branches
- [x] Bei offenem Editor folgt die Karte auch nach mehr als 5 Minuten ohne Eingabe
- [x] Ein Test ändert Dateien eines Fixture-Projekts und prüft die Nachricht des Workers an den Editor gegen das Fake des Orca-Hosts
- [x] `npm run verify` läuft grün
