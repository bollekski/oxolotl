---
type: story
blocked_by: [release-1/070-issue-tracker/010-read-issues]
review: required
built: e655e9b7d9dd3b4e4a5b9b8b936dca37ab56431e
verified: 8a4fbb05b6c1eff37a0c484c62f884aab4c5b677 review
---
# Die Karte zeigt ein Projekt mit Issue-Tracker und lädt neu; Schulden kommen aus einem Zwischenspeicher

## Goal
Die Oberfläche in Orca zeigt ein Projekt mit Issue-Tracker wie ein lokales (Karte, Listenbaum, Läufe), mit einem Knopf „Neu laden“ und einem automatischen Neuladen, dessen Intervall der Nutzer wählt; `oxo debts --path <file>` antwortet ohne Netzaufruf, solange der Zwischenspeicher der Schulden jünger als 60 s ist.

## Context
Changes: `src/data/work-store.github/`, `src/host/plugin-worker/main.ts`, `src/host/plugin-worker/watch.ts`, `src/host/plugin-worker/map-settings.ts`, `src/host/plugin-worker/map-handlers.ts`, `src/host/plugin-ui/map/controls.ts`, `src/host/plugin-ui/texts/`, `src/host/cli/debts.ts`, `src/host/cli/main.ts`, `docs/components.md`, `test/data/`, `test/cli/`, `test/plugin-worker/`, `test/plugin-ui/`.

Zusammengelegt am 2026-12-01 aus den Stories `070-map-refresh` und `080-debt-cache`, um Läufe zu sparen; beide halten gelesene Issues frisch.

Design: bewusst ohne Entwurf (Entscheidung des Nutzers, 2026-11-30). Knopf und Auswahl folgen den Komponenten von Orca (`.claude/rules/ui.md`) und liegen bei den übrigen Steuerelementen der Karte.

Baut auf `010-read-issues`. Heute erfährt der Plugin-Worker Änderungen über `watch` des Vertrags; der lokale Adapter beobachtet seinen Ordner. Auswahl aus, 5, 10, 30, 60 s, Standard 30 s, gespeichert je Projekt und Nutzer wie die übrigen Karteneinstellungen des Plugins, nicht in `.oxolotl/oxolotl.json`. Bei lokalem Work Store sind Knopf und Auswahl unsichtbar. Eigene Änderungen über `oxo` erscheinen sofort. Fehlt die Anmeldung, zeigt die Karte die Meldung von `oxo` mit dem nächsten Schritt.

Der Read-Hook (`src/host/read-hooks/claude-code.ts`) ruft bei jedem Lesen einer Datei `oxo debts --path <file> --json`. Zwischenspeicher unter `.git/`, höchstens 60 s alt; Schreibvorgänge über `oxo` erneuern ihn. Nur `debts` liest daraus; alle übrigen Befehle lesen GitHub direkt.

Vorschlag: `watch` des GitHub-Adapters fragt im gewählten Intervall geänderte Issues mit `since` ab und meldet `changed` nur bei einer Änderung; der Knopf löst dieselbe Abfrage sofort aus.

## Acceptance criteria
- [x] Mit dem gefälschten Transport zeigt die Karte eines GitHub-Projekts dieselben Einträge wie `oxo status --json`, Listenbaum und Läufe eingeschlossen; ohne Anmeldung zeigt sie die Meldung mit `gh auth login`.
  - evidence: test/cli/github.test.ts 'uses the CLI work tree for the map, list and runs and returns the CLI login error' vergleicht Karte und Listenbaum mit status --json, prüft Lauftitel und die gh auth login-Meldung.
- [x] Eine Änderung eines Issues erscheint spätestens nach dem gewählten Intervall, mit „aus“ erst nach „Neu laden“; „Neu laden“ zeigt sie sofort.
  - evidence: test/cli/github.test.ts prüft bei 5 s: kein Neuladen ohne Änderung, Neuladen nach Änderung im Tracker innerhalb eines Takts, bei Aus kein Neuladen; test/plugin-ui/map-refresh.test.ts prüft den sofortigen Aufruf per Neu laden (df24c39).
- [x] Die Auswahl bietet aus, 5, 10, 30 und 60 s, startet bei 30 s und behält den Wert je Projekt über einen Neustart des Plugins; bei lokalem Work Store sind Knopf und Auswahl unsichtbar.
  - evidence: test/plugin-ui/map-refresh.test.ts prüft die fünf Optionen, 30 s und die ausgeblendeten Steuerelemente bei lokalem Store; test/cli/github.test.ts prüft 30 s als Standard, Speicherung je Projekt und Aus nach Neustart.
- [x] Zwei Aufrufe von `oxo debts --path <file> --json` innerhalb von 60 s lösen genau einen Abruf der Schulden aus, nach 60 s fragt der nächste neu; nach `oxo add debt`, `oxo set` oder `oxo unset` an einer Schuld zeigt der nächste Aufruf die Änderung.
  - evidence: test/cli/github.test.ts zählt einen Abruf für zwei Pfade, einen neuen nach 60 s und prüft das Ergebnis nach add debt, set und unset.
- [x] Der Zwischenspeicher liegt unter `.git/` und taucht in `git status` nicht auf; ein unlesbarer wird verworfen und neu geholt; `oxo status` liest nie aus ihm.
  - evidence: test/cli/github.test.ts prüft .git/oxo-issue-debts.json, unverändertes git status, Neuabruf nach beschädigtem Cache und frische Issues bei oxo status.
- [x] `npm run verify` läuft grün.
  - evidence: npm run verify grün auf df24c39 (87 Testdateien, 1086 Tests).
