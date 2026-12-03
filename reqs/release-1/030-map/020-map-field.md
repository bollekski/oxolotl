---
type: story
blocked_by: [release-1/030-map/010-editor-list, release-1/020-work-core/020-frontier]
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Vorgängerkarte im Editor

## Goal
Der Editor öffnet auf der Sternkarte, die alles zeigt und tut wie die Vorgängerkarte, über die Ebenen Projekt, Epic und Feature.

## Context
Changes: `src/host/plugin-ui/map/`, `src/host/plugin-ui/editor.ts`, `src/host/plugin-ui/editor.check.ts`, `src/host/plugin-ui/texts/en.ts`, `src/host/plugin-ui/texts/de.ts`, `src/host/plugin-worker/main.ts`, `orca-plugin.json`, `test/plugin-ui/map-model.test.ts`, `test/plugin-worker/map-settings.test.ts`

`src/host/plugin-ui/map/` ist neu und nimmt rund zwölf Module aus dem Vorgänger auf. Die Story ist auf Wunsch des Nutzers so grob geschnitten (Kamera und Puls zusammen mit dem Feld); die Session wird groß.

Design: deliberately without design. Vorlage ist die laufende Karte des Vorgänger-Plugins (Spec, „Umsetzungsentscheidungen“): Ernte aus dessen Code, kein Neuentwurf. Die früheren Kartenentwürfe (`Map-*`, `Main`) sind verworfen.

- Module im Vorgänger: `map-model` (Feld, Ränge, Bahnen, Wegpunkte, Labels, Einpassen, Zoom, Puls) mit seinem Test `map-model.test`, `map`, `map-svg`, `map-world`, `map-node`, `map-css`, `map-head`, `map-focus`, `map-camera`, `map-tune`, `map-controls`, `map-settings` und die Texte `map` in en und de. Übernimm sie samt Verhalten; jede Abweichung, die Domain Model v2 nicht verlangt, legst du vorher dem Nutzer vor.
- Nicht übernommen: `map.publish`, `map.lists` und `map.changed` für des Vorgängers Sidebar-Panel (keine Sidebar, Spec), der Review-Knopf (`nextReview`; Domain Model v2 kennt `review: pending` nicht, Entscheidung des Nutzers 2026-11-24). Peek, Agentenliste und Abzeichen kommen in `070-agent-badges`, delivery am Stern in `030-map-delivery`.
- Der Vorgänger liest `rqm status --json`; oxolotl liest `src/logic/work.contract`. Der Zustand eines Sterns (`StarState`: `closed`, `free`, `blocked`) kommt aus delivery, disposition und blocked (`docs/domain-model.md`, „Derived dimensions“).
- Puls, Waagrecht und Bewegung liegen in `orca.storage` je Workspace, nicht wie im Vorgänger in einer Datei im Projekt (Entscheidung des Nutzers 2026-11-24). Das braucht die Capability `storage:own`.
- Unter 640 CSS-Pixeln (`MAP_MIN_WIDTH`) öffnet der Vorgänger auf der Liste; das gilt hier auch.
- Abnahme der Karte: neben der Vorgängerkarte mit denselben Daten (Spec, Testentscheidungen); die macht `080-acceptance`.

## Acceptance criteria
- [x] Der Editor öffnet auf der Karte des Projekts: Kinder als Sterne in Rängen nach `blocked_by`, Bahnen zum Zielstern, erledigte Sterne im Orbit um das Ziel
- [x] Ein Klick auf eine Tür steigt in Epic oder Feature ab, die Kopfzeile führt zurück
- [x] Labels werden gekürzt, überlappende nach Vorrang ausgeblendet, Hover zeigt den vollen Titel, Fokus und Auswahl heben den Stern hervor
- [x] Ein gewählter Stern öffnet sein Panel mit ID und Titel
- [x] Einpassen, Ziehen, Zoomen, Doppelklick in die Ruhelage und Pfeiltasten zwischen Sternen verhalten sich wie im Vorgänger
- [x] Puls mit Wellen läuft auf offenen Bahnen, trifft er das Ziel, sendet es dieselbe Welle wie ein Stern beim Aussenden; der Puls-Regler meldet einen Wert außerhalb seiner Grenzen
- [x] Puls, Waagrecht und Bewegung gelten nach Schließen des Editors und Neustart des Workers weiter
- [x] Die übernommenen Tests aus `map-model.test` laufen in `test/plugin-ui/map-model.test.ts` grün
- [x] Karte, Tür-Ebene, Puls-Regler und Waagrecht sind hell und dunkel per `orca plugin shot` aufgenommen und geprüft
- [x] `npm run verify` läuft grün

## Nicht Teil davon
- delivery am Stern, Abzeichen, Peek, Agentenliste, Lauf starten, Live-Aktualisierung.
- Organische Baumansicht (Spec, „Nicht im Umfang“).

## Addendum
- `ItemStatus` (`src/logic/work.contract`) trägt neu `file` und `blockedBy` (`blocked_by` wie geschrieben): Die Karte zieht Bahnen, Ränge und Gäste wie die Vorlage allein aus offenen Blockern; erfüllte lässt sie weg (Ziel delivered oder `wontfix`, ein Container, sobald jede Unit darunter es ist). `status --json` und `next --json` geben beide Felder aus, additiv nach `docs/cli-json.md`, schemaVersion bleibt 1.
- Zustand eines Sterns: `closed` bei `wontfix` oder delivered, ein Epic oder Feature sobald jede Story und jeder Bug darunter es ist (wie `blocked` in `docs/domain-model.md`); `blocked` bei nicht leerem `blocked`, bei Disposition `needs-triage`/`needs-info` oder offener Bahn hinein; sonst `free`. `ready-for-agent` und `ready-for-human` halten nicht, anders als des Vorgängers `triage`.
- Abweichungen vom Vorgänger, die Domain Model v2 oder die Story verlangen: kein „Loop starten“ (oxolotl kennt keinen Loop über eine Ebene, „Lauf starten“ kommt in `060-run-start`), keine Session- und Verb-Knöpfe im Panel, kein Review-Zeichen und kein Review-Knopf, keine Abzeichen, Agentenliste und Peek (`070-agent-badges`), keine Live-Aktualisierung (`050-live-work`). Der Text des leeren Feldes nennt keine Requirements-Seite.
- „Öffnen“ im Panel bleibt wie im Vorgänger und läuft über die neue Anfrage `item.open`, die die Datei des Work Items in Orcas Editor öffnet.
- Karte und Liste sind zwei Ansichten eines Editors, umgeschaltet über „Karte | Liste“ in der Kopfzeile, wie es der Entwurf `docs/designs/release-1/030-map/010-editor-list/Editor.dc.html` zeigt; beide bleiben gemountet und behalten ihren Zustand.
- Einstellungen liegen in `orca.storage` unter `map.settings:<Projektordner>`. Sind sie unbrauchbar, zeigt der Editor den Grund und „Einstellungen der Karte zurücksetzen“, das die Vorgaben speichert.
- Die Pulsgrenzen (`DEFAULT_PULSE`, `PULSE_LIMITS`, `pulseFault`) liegen in `src/host/plugin-worker.contract/map-settings.ts`, weil Editor und Worker sie beide prüfen.
- `fit` heißt `fitView`: biome hält `fit(` für einen fokussierten Test.
- Endpuls (Entscheidung des Nutzers 2026-11-24): Trifft der Puls über eine offene Bahn das Ziel, sendet das Ziel dieselbe verblassende, wachsende Welle (`k-wave`) wie ein freier Stern beim Aussenden. Sie ersetzt den Schlag des Ziel-Halos, mit dem der Vorgänger antwortet.
- Review (2026-11-24): Ein Epic oder Feature, dessen Stories und Bugs alle `wontfix` sind, ist `closed` und gibt seine Abhängigen frei, wie `blocked_by` in `src/logic/work/blocked.ts`.
- Startebene (Entscheidung des Nutzers 2026-11-24): Der Editor öffnet wie der Vorgänger auf der zuletzt gezeigten Ebene. `MapSettings.level` speichert sie mit den übrigen Einstellungen; ist das Epic oder Feature verschwunden, öffnet die Karte auf dem nächsten Vorfahren, sonst auf dem Projekt (`standingLevel`). Gespeicherte Einstellungen ohne `level` gelten als unbrauchbar und zeigen „Einstellungen der Karte zurücksetzen“.
- Texte im Panel folgen `docs/domain-model.md`: der Zustand heißt „blocked“, der Fortschritt zählt abgehakte Kriterien, und ein Stern, den nur seine Disposition hält, sagt das.
