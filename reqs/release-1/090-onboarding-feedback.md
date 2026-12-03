---
type: feature
first_delivered: true
---
# Rückmeldungen zum Onboarding und zur Veröffentlichung

## Goal
Ein neuer Nutzer kommt mit seinem eigenen Skillset durch Setup und Stufen bis zum ersten geschnittenen Epic. Er sieht, dass er jede Wahl später ändern kann, und findet ein öffentliches Repo vor, das aufgeräumt, als frühe Version gekennzeichnet und für Beitragende vorbereitet ist.

## Spec

Geschrieben am 2026-12-01 aus der Rückmeldung des Nutzers nach einem Durchlauf des Onboardings
(„ansonsten ist der Prozess gut“). Jeder Punkt wurde einzeln mit dem Nutzer entschieden.

### Onboarding

1. **North Star:** Stufe 1 schreibt `north-star.md` und kein eigenes `docs/brief.md`. Der Brief
   ist der North Star: ein Dokument und ein Begriff weniger. Wie die Stufe erkannt wird
   (`kind: brief`), passt sich an.
2. **Ursprünglicher Auftrag und Stufe 7:** Stufe 1 hält den Auftrag des Nutzers im Wortlaut im
   North Star fest. Ein geführter Einstieg in Stufe 7 schneidet daraus das erste Epic mit
   Features, über `shape`.
3. **Session-Wahl:** Am Ende jeder Stufe und des Setups stehen beide Wege, eine frische Session
   oder hier weiter mit dem nächsten Stage-Skill. Bei großem Kontext wird die frische Session
   empfohlen. Heute nennen die Stage-Skills fest „fresh session“.
4. **Alles änderbar:** Jede Stufe sagt am Ende einmal, wie man sie ändert, die Factory-Stufe
   eingeschlossen. Neu: Eine erreichte Stufe lässt sich wieder öffnen und `setup` erneut
   ausführen, ohne dass Bestehendes überschrieben wird.
5. **Erst Optionen, dann Entwurf:** Factory, Architektur und Stack legen zuerst zwei bis drei
   Optionen mit ihrer Abwägung vor und schreiben den Entwurf erst nach der Wahl des Nutzers. Brief
   und Sizing schlagen weiter direkt vor.
6. **Regelwerke:** Eine eigene Stufe bietet je nach Größe Regelpakete an, etwa fail-loud, Clean
   Code und Architektur. Jedes Paket lässt sich einzeln abwählen, und die gewählten werden zu
   Projektregeln. Ihre Nummer und die Abgrenzung zu Stufe 6 (`principles`, `verify`) legt der
   Schnitt fest.
7. **AGENTS.md:** Das Setup pflegt einen Block in `AGENTS.md` mit Pointern auf North Star,
   Regeln, `oxo` und Gates; `CLAUDE.md` enthält nur `@AGENTS.md`. Der heutige Block
   `## Agent skills` des Adapters `matt-pocock` geht darin auf. Vorhandener Text wird ergänzt,
   nie ersetzt.
8. **Eigenes Skillset (Prio hoch):** Die erste Frage im Setup lautet „Möchtest du ein Skillset
   aufsetzen?“, ja oder nein. Ja führt durch Wahl, Installation und Zuordnung (`map-skills`),
   nein nimmt das mitgelieferte Skillset. Die Frage steht am Anfang, weil die Stufen 1 bis 6 und
   alle Work Items mit den zugeordneten Skills laufen; am Ende käme sie für die Stufen zu spät.
   Das Setup zeigt zum Schluss die Zuordnung von Zweck zu Skill.
9. **oxolotls eigene Skills:** `oxo init` legt die Operator-Skills (`oxolotl`, `override`,
   `shape` …) für jeden Pipeline-Agenten ins Projekt und meldet das. Ein Update des Plugins
   aktualisiert sie.
10. **Übersicht statt Cheat-Sheet:** Es gibt kein Cheat-Sheet. Die Startansicht listet die
    Aktionen (Session, Override, Lauf, Stufe) mit je einem Satz; Override wird dort zur Aktion.
    Grund: `north-star.md`, „A flow that needs explaining is a flow to simplify.“
11. **Bestehende Projekte:** Stufe 1 und die Architektur-Stufe lesen vorhandene Doku (README, ADRs,
    `docs/`) und schlagen vor, sie zu übernehmen, statt neu zu fragen. Für solche Projekte
    empfiehlt `setup` diese Stufen statt „none“.

Gestrichen: Die Stage-Skills sollen nicht kritischer werden, weder durch eine Gegenposition noch
durch Evals.

### Veröffentlichung

12. **README:** Ein Satz unter dem Logo sagt: frühe Version, Breaking Changes möglich, Feedback
    erwünscht. Die Version beginnt bei 0.x.
13. **Public-Scan:** `reqs/` bleibt öffentlich. Was nicht öffentlich wird, kommt nach `.notes/`
    statt gelöscht zu werden, darunter `docs/herdr-integration-plan.md` und `.oxolotl/runs/`.
    Frühere Projektnamen und private Bezüge werden gesucht und entfernt. Die neue
    Wurzel entsteht über `release-1/050-publish/015-fresh-root-commit`. Ob `.notes/` ins
    öffentliche Repo kommt, klärt der Schnitt.
14. **Sprache:** Der deutsche Bestand in `reqs/` bleibt. Neue Items sind ab der Veröffentlichung
    englisch.
15. **CI und CONTRIBUTING:** Ein Workflow führt `npm run verify` auf jedem PR aus. Eine kurze
    `CONTRIBUTING.md` nennt `verify`, die Tests unter `test/` und die Architekturtests. Beides
    steht vor dem Katalog-Eintrag.
16. **Changelog und Migration:** `CHANGELOG.md` beginnt mit dem ersten npm-Release. Jede
    Änderung an Config-Schema oder CLI-JSON braucht einen Eintrag. `oxo check` meldet eine
    veraltete `.oxolotl/oxolotl.json` mit ihrem Migrationsschritt.

### Navigation

17. **Feste Kopfzeile:** Die Navigation sitzt in einer Kopfzeile an fester Stelle. Links steht
    der Pfad gekürzt (erstes Glied … letzte zwei, der Rest im Tooltip), rechts die Aktionen mit
    fester Breite. prototype: Der Nutzer zeichnet den Entwurf, bevor geschnitten wird.
18. **Knopf „Back“:** Er gehört zur Lese-Ansicht der Runs bei schmalem Fenster
    (`src/host/plugin-ui/runs/css.ts`). Als Bug prüfen: Erscheint er bei breitem Fenster oder
    ohne Overlay, fällt er dort weg. Ansicht und Fensterbreite liefert der Nutzer.
19. **Maustasten:** In der Karte gehen Maustaste 4 und 5 im Verlauf der Auswahl zurück und vor.
    Keine Tastenkürzel.

## State

`010-record-delivery` belegt die bereits per Override gelieferten Änderungen. Nach der letzten gewählten Stufe bietet der Stage-Skill den Schnitt des ersten Epics an. Stufe 7 hält die Regelpakete. Erneutes `oxo init` übernimmt die mitgelieferten Skills der installierten Version ins Projekt.

Die Bereinigung vor dem öffentlichen Commit und das Freischalten des Repos stehen in `release-1/050-publish/015-fresh-root-commit` und `release-1/050-publish/020-public-repo`. Das npm-Release steht in `release-1/050-publish/030-npm-publish`.
