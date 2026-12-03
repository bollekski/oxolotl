---
type: story
blocked_by: [release-1/030-map/010-editor-list, release-1/030-map/020-map-field, release-1/030-map/030-map-delivery, release-1/030-map/040-list-todos-debts, release-1/030-map/050-live-work, release-1/030-map/060-run-start, release-1/030-map/070-agent-badges]
skill: mattpocock-skills:wizard
built: 2bfccf7734b4c3c45ea01e3fb6b60023b3fef416
---
# Abnahme von Karte und Listenbaum

## Goal
Der Nutzer hat jede Ansicht des Editors mit den Daten dieses Repos angesehen und abgenommen.

## Context
Changes: `src/host/plugin-ui/map/`, `src/host/plugin-ui/list.ts`, `src/host/plugin-ui/texts/en.ts`, `src/host/plugin-ui/texts/de.ts`

Handarbeit mit dem Nutzer, deshalb `wizard`. Die Dateien oben ändern sich nur, wenn die Abnahme etwas findet.

- Testentscheidung der Spec: Die Karte gilt als abgenommen, wenn der Nutzer sie neben der Vorgängerkarte mit denselben Daten gesehen hat und keinen Unterschied außer denen aus Domain Model v2 findet (delivery am Stern, Abzeichen mit Rolle und Agent, „Lauf starten“, Texte aus den Textmodulen).
- Design: Entwürfe unter `docs/designs/release-1/030-map/`; maßgeblich für Listenbaum, Zustände und Lauf starten, nicht für die Karte.

## Acceptance criteria
- [x] Der Nutzer hat die Karte jeder Ebene neben der Vorgängerkarte mit den Daten dieses Repos gesehen und keinen Unterschied außer denen aus Domain Model v2 gefunden
- [x] Der Nutzer hat Listenbaum, Suche, Todos und Schulden sowie die Zustände Laden, leer und Fehler in en und de gesehen und abgenommen
- [x] Der Nutzer hat einen Lauf aus der Karte gestartet und das Abzeichen am Stern gesehen
- [x] Der Nutzer hat jede geänderte Ansicht als Ganzes abgenommen: lesbar, ruhig, stimmig in Menge und Anordnung
- [x] `npm run verify` läuft grün
