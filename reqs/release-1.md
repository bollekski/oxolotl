---
type: epic
first_delivered: true
---
# Release 1

## Goal
Ein Nutzer installiert oxolotl aus Orcas Community-Katalog, sieht die Arbeit seines Projekts als Karte und Listenbaum in Orca, führt sie wahlweise lokal oder in GitHub Issues, prüft sie mit `check` und lässt eine Story über Orcas Coordinator bauen, verifizieren und nachbessern.

## Umfang

Release 1 enthält sechs Teile:

1. Den Requirements-Kern: Work Items, ihre abgeleiteten Dimensionen, `check` und die Frontier.
2. Baum und Karte der Arbeit in Orca.
3. Einen Lauf einer Story über Orcas Coordinator.
4. Den Umstieg von `rqm`: fehlende Befehle und `oxo migrate` (Feature `025-rqm-cutover`).
5. `oxo` als einzige Schnittstelle zur Arbeit (Feature `060-work-interface`).
6. Einen Issue-Tracker als zweites Backend, zuerst GitHub Issues (Feature `070-issue-tracker`).

Alles andere wartet: Stufen 1 bis 6 über das hinaus, was der Kern braucht, Größenskala und
Risiko-Gates, ein zweiter Document Store, Read-Hooks je Agent, Debt-Trigger,
Suche in Dokumenten, Freigaben. Welche Komponenten Release 1 baut, zeigt `docs/components.md`.

Grund: Ein früher Eintrag in Orcas Community-Katalog zieht fähige Beitragende an und wiegt
schwerer als ein vollständigeres erstes Release (`north-star.md`, Ziel).

- Release 1 steht allein: Ein Nutzer setzt es ohne die späteren Teile in einem Projekt ein.
- Jeder spätere Teil kommt hinter eine Schnittstelle, die Release 1 schon nennt, ohne Umbau des
  Kerns.

## Addendum

2026-11-30: Teile 5 und 6 kommen dazu, und npm-Paket und Katalog-Eintrag warten auf Teil 6.
Entscheidung des Nutzers. Grund: Die meisten Nutzer führen ihre Anforderungen in GitHub; ein
Einstieg mit GitHub zieht schneller Nutzer und Beitragende an als ein früherer Eintrag ohne. Der
Zweck bleibt, Beitragende zu gewinnen; nur der Weg dorthin ändert sich. „Entfernte Quellen“ ersetzt Teil 6.
2026-11-30: Teil 7 kommt dazu: Einrichten mit `oxo init` und dem Skill `setup`, austauschbare
Skillsets und Skills an Work Items (`080-setup`), Größe und Risiko (`085-size-scale`) und die
Stufen 1 bis 6 (`087-project-stages`). npm-Paket und Katalog-Eintrag warten auch darauf.
Entscheidung des Nutzers: Ein Onboarding in Minuten bringt Nutzer und Beitragende. Freigaben
bleiben zurückgestellt (`approvals`).
