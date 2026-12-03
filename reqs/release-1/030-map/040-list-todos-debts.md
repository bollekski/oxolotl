---
type: story
blocked_by: [release-1/030-map/010-editor-list, release-1/020-work-core/060-todos-and-debts]
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Todos und Schulden im Listenbaum

## Goal
Der Listenbaum zeigt neben den Work Items die Todos und Schulden des Projekts, auch in der Suche.

## Context
Changes: `src/host/plugin-ui/list.ts`, `src/host/plugin-ui/editor.check.ts`, `src/host/plugin-ui/texts/en.ts`, `src/host/plugin-ui/texts/de.ts`, `src/host/plugin-worker/main.ts`, `test/plugin-worker/work.test.ts`

Design: `docs/designs/release-1/030-map/040-list-todos-debts/`, `List.dc.html`, `List-search-de.dc.html`. Der Entwurf führt Todos und Schulden als eigene Gruppen.

- Todo und Schuld: `docs/domain-model.md`, „Work items“ und „Debt“. Eine Schuld steht nie in der Frontier.
- Die Karte zeigt keine Todos und Schulden; das hielt auch der Vorgänger so.

## Acceptance criteria
- [x] Der Listenbaum zeigt Todos und Schulden in eigenen Gruppen mit Titel
- [x] Die Suche findet Todos und Schulden nach ID und Titel
- [x] Der Request-Handler liefert Todos und Schulden aus dem Fixture-Projekt im Test gegen das Fake des Orca-Hosts
- [x] Listenbaum und Suche sind hell und dunkel per `orca plugin shot` aufgenommen und gegen den Entwurf geprüft
- [x] `npm run verify` läuft grün

## Addendum
- Eine Schuld zeigt ihren Zustand (offen, akzeptiert) als Badge und ihre Größe in der letzten Spalte. Der Entwurf zeigt „Größe · Zinsen“ („L · 3“); `docs/domain-model.md` gibt einer Schuld keine Zinszahl, darum fehlt sie.
- Die Gruppe Todos zeigt nur offene Todos, wie die Zustände des Entwurfs (offen, fällig).
- `src/host/plugin-ui/editor.check.ts` gibt es nicht: Ein Custom Editor hat keine Szenarien (`docs/orca-facts.md`). Die Bilder liefen auf `test/fixtures/basic/reqs` über eine temporäre `oxolotl.yaml` und einen Marker mit dem Projektordner: Liste hell und dunkel, Suche „pa“ hell und dunkel.
- In den Themes der Bilder fehlt `--orca-warning`; das Badge „fällig“ fällt auf die gedämpfte Farbe zurück, der Text trägt den Zustand.
- Review: Ein Projekt mit nur Todos oder Schulden zeigt Inhalt, nicht den leeren Zustand; `work.list` ist leer erst ohne Work Item, offenes Todo und Schuld.
- Review: Wie im Entwurf steht die Gruppe Work Items auch dann, wenn die Suche nur Todos oder Schulden trifft; Todo- und Schuld-Zeilen lassen sich nicht auswählen, und die Größe einer Schuld trägt keinen Tooltip, den der Entwurf nicht kennt. Aufgenommen: Suche „parser“ hell und dunkel.
