---
type: story
review: required
refs: [ADR-0008, ADR-0009, docs/domain-model.md]
built: ee1451d895c172ba6ef40b7c789af45accad9e4b
verified: ee1451d895c172ba6ef40b7c789af45accad9e4b micha
---
# Blockaden auf der Karte aus dem Work-Modul ableiten

## Goal
Die Karte zeigt die vom Work-Modul ermittelten Blockaden und zeichnet daraus die Bahnen der aktuellen Ebene.

## Context
Changes: `src/logic/work/blocked.ts`, `src/logic/work/status.ts`, `src/logic/work.contract/index.ts`, `src/host/plugin-worker/main.ts`, `src/host/plugin-ui/map/model.ts`, `test/logic/work.test.ts`, `test/plugin-ui/map-model.test.ts`, `test/plugin-ui/map-delivered.test.ts`.

Design: deliberately without design. Maßgeblich ist die bestehende Karte mit den Regeln aus dem Abschnitt „Umsetzungsentscheidungen“ des Features.

`blockersOf` ermittelt wirksame Blocker aus direkten und geerbten Abhängigkeiten. `buildField` liest zusätzlich die Rohwerte aus `blockedBy` und entscheidet erneut, welche davon erledigt sind. Der Worker lässt Todos aus dem Baum der Karte weg. Deshalb kann ein erledigtes Todo dort als unbekannter Blocker erscheinen. Ebenso kann die gespeicherte Abhängigkeit einer untergeordneten `wontfix`-Story eine Bahn zu ihrem Feature auslösen, obwohl das Work-Modul keine Blockade ableitet.

## Acceptance criteria
- [x] Das Work-Modul entscheidet, welche direkten Abhängigkeiten noch blockieren und welche Blocker geerbt werden. Die Karte bildet aus diesen Ergebnissen Bahnen und Gaststerne für die aktuelle Ebene.
  - evidence: `test/logic/work.test.ts` prüft die direkten und geerbten Blocker. `test/plugin-ui/map-delivered.test.ts` prüft die Projektion auf Bahnen und Gaststerne.
- [x] Ein erledigtes Todo löst die Blockade der abhängigen Story auf. Die Karte zeigt die Story ohne diesen Blocker und bleibt benutzbar.
  - evidence: `test/plugin-worker/work.test.ts` baut aus `work.list` die Karte und findet `060-after-verified` unter den freien Sternen.
- [x] Ein bekanntes offenes Todo hält die abhängige Story blockiert und bleibt im Todo-Bereich der Liste. Die Karte behandelt einen wirklich unbekannten Blocker weiterhin als Fehler.
- [x] Eine `wontfix`-Story zieht allein durch ihre gespeicherte Abhängigkeit keine Bahn zu ihrem Feature. Geerbte offene Blocker eines Features führen weiterhin zu den offenen Sternen der Ebene.
  - evidence: `test/plugin-ui/map-delivered.test.ts` prüft das offene Feature ohne die Bahn der `wontfix`-Story sowie die Gastbahn vom geerbten Blocker zum offenen Stern.
- [x] Eine erledigte Story bleibt im Orbit, auch wenn sie selbst oder ihr Feature einen offenen Blocker nennt. Die JSON-Felder `blockedBy` und `blocked` behalten für CLI-Aufrufer ihre jeweilige Bedeutung.
  - evidence: `test/plugin-ui/map-delivered.test.ts` prüft den Orbit mit eigenem und geerbtem Blocker. Die JSON-Snapshots in `test/cli/status.test.ts` und `test/cli/next.test.ts` prüfen Schema 1, `status.test.ts` prüft zusätzlich die wirksamen Blocker.
- [x] `npm run verify` läuft grün.
  - evidence: `npm run verify` lief mit Typecheck, Biome und 788 Tests in 62 Testdateien erfolgreich durch.
