---
type: story
blocked_by: [release-1/030-map/060-run-start, release-1/040-story-run/050-run-advance]
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Agenten an den Sternen

## Goal
Eine Story mit laufender Task trägt an ihrem Stern ein Abzeichen mit Rolle und Agent; ein Klick holt dessen Terminal nach vorn.

## Context
Changes: `src/host/plugin-worker/main.ts`, `src/host/plugin-worker/live.ts`, `src/host/plugin-ui/map/`, `src/host/plugin-ui/texts/en.ts`, `src/host/plugin-ui/texts/de.ts`, `src/host/plugin-ui/editor.check.ts`, `orca-plugin.json`, `test/plugin-worker/live.test.ts`, `test/plugin-ui/map-live-model.test.ts`

Design: deliberately without design. Vorlage ist die laufende Karte des Vorgänger-Plugins (Spec, „Umsetzungsentscheidungen“): Ernte aus dessen Code, kein Neuentwurf.

- Module im Vorgänger: `map-live-model` mit Test `map-live-model.test`, `map-live`, `map-agents` (Liste der Agenten ohne Story), `map-peek` (Overlay mit den neuesten Terminalzeilen und „Zum Terminal“). Peek und Agentenliste werden übernommen, der Review-Knopf nicht (Entscheidung des Nutzers 2026-11-24).
- Abweichung nach Domain Model v2: der Vorgänger hängt Agenten über Sitzungen und den Fokus eines Agenten an; oxolotl findet die Tasks einer Story über das Titelpräfix (`docs/domain-model.md`, „Runs“) in der `task-list` der Läufe, deren IDs der Worker in `orca.storage` hält (`060-run-start`). Die Suche über das Präfix baut `runner.orca` in `release-1/040-story-run/050-run-advance`.
- Rolle kommt aus dem Step der Task, Agent aus der Rolle der Pipeline (`docs/components.md`, „Project settings“).
- `agent.status.changed`, `task-list`-Statuswerte und `orphaned`: `docs/orca-facts.md`. Wie ein Klick ein Terminal nach vorn holt, ist dort noch nicht gemessen: miss es und trag den Fakt ein.

## Acceptance criteria
- [x] Ein Stern mit einer Task im Status `dispatched` trägt ein Abzeichen mit Rolle und Agent
- [x] Ein Klick auf das Abzeichen holt das Terminal des Agenten in Orca nach vorn
- [x] Der Peek zeigt die neuesten Zeilen des Terminals und folgt dem Ende, solange der Nutzer nicht hochscrollt
- [x] Die Agentenliste nennt die Agenten des Workspace, die an keiner Story arbeiten
- [x] Endet oder scheitert eine Task, verschwindet ihr Abzeichen ohne Neuladen
- [x] Ein Test prüft die Abzeichen aus einer aufgezeichneten `task-list` gegen das Fake des Orca-Hosts
- [x] `docs/orca-facts.md` nennt mit Version und Datum, wie der Worker ein Terminal nach vorn holt
- [x] Abzeichen, Peek und Agentenliste sind hell und dunkel per `orca plugin shot` aufgenommen und geprüft
- [x] `npm run verify` läuft grün

## Nicht Teil davon
- Review-Knopf des Vorgängers.
- Ein `run:`-Schlüssel in der Story (`docs/domain-model.md`, „Runs“).
