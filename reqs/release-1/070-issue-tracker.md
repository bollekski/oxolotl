---
type: feature
blocked_by: [release-1/060-work-interface]
first_delivered: true
---
# Issue-Tracker als Backend, zuerst GitHub Issues

## Goal
Ein Projekt führt seine gesamte Arbeit wahlweise lokal oder in einem Issue-Tracker, zuerst GitHub Issues, und `oxo`, Skills, Läufe und die Oberfläche in Orca arbeiten damit wie mit dem lokalen Work Store.

## Spec

Geschrieben am 2026-11-30 nach einem Interview mit dem Nutzer über `/shape`. Grundlage: die
Notizen des Nutzers zum nächsten Schritt nach Release 1 (nicht im Repo), `north-star.md` und das
ersetzte Feature `remote-sources`.

### Problem

Die meisten Nutzer führen ihre Anforderungen in GitHub. Ein Entwickler im Team bekommt Epics und
Features von einer dritten Person, etwa dem Product Owner, in GitHub, bespricht den Schnitt mit
dem Agenten, lässt die Stories bauen und stellt am Ende einen PR. oxolotl hält heute alles lokal.
Der Nutzer erwartet von einem Onboarding mit GitHub schnell Nutzer und damit Beitragende.

### Lösung

Ein zweites Backend hinter `work-store.contract` bildet alle Typen auf Issues ab. Erster Adapter
ist GitHub Issues. Wo GitHub eine Funktion für einen Fakt hat, nutzt der Adapter sie; die übrigen
Fakten stehen in einem maschinenlesbaren Block im Issue-Text.

Aus der Recherche des Nutzers: Sub-issues verschachteln Epic, Feature und Story nativ, und GitHub
rechnet den Fortschritt hoch. Issue Types und Labels typisieren. Projects v2 bietet Roadmap und
Kanban über denselben Issues.

### Anforderungen

- Ein Projekt wählt in `.oxolotl/oxolotl.json` genau ein Backend, lokal oder Issue-Tracker. Alle Typen
  liegen dort: Epic, Feature, Story, Bug, Todo und Schuld.
- Abbildung in GitHub:
  - Eltern-Eintrag: Sub-issue.
  - Typ: Issue Type; fehlen Issue Types im Repo, ein Label.
  - `blocked_by`: GitHubs Abhängigkeiten zwischen Issues.
  - `wontfix`: geschlossen mit Grund „not planned“.
  - Kriterien: Checkboxen im Issue-Text, Prüfzeilen eingerückt darunter wie lokal.
  - Übrige Fakten (`built`, `verified`, `changes`, `review`, `refs`, `disposition`, `pays`,
    Todo- und Schuldfelder): ein maschinenlesbarer Block im Issue-Text.
  - Projects v2 ist nicht nötig; ein Team kann es über denselben Issues nutzen.
- Status: GitHub gewinnt. Ein Issue, das mit „completed“ geschlossen ist, gilt als geliefert,
  gleich was die Fakten sagen. Für ein offenes Issue leitet oxolotl den Status aus den Fakten ab
  wie lokal.
- Schließen ist je Projekt einstellbar:
  - `oxo` (Standard): Ist ein Eintrag geliefert (`built` ohne `review: required`, oder
    `verified`), schließt `oxo` sein Issue mit „completed“.
  - PR: Der PR der Arbeit trägt `Closes #<n>`, und GitHub schließt das Issue beim Merge.
- Die Oberfläche in Orca zeigt ein Projekt mit Issue-Tracker wie ein lokales: Karte, Listenbaum und
  Läufe. Änderungen in GitHub erscheinen nach kurzer Verzögerung.
- `check` meldet, was im Tracker nicht zur Abbildung passt, etwa ein Issue ohne Typ oder einen
  unlesbaren Faktenblock, mit Issue und nächstem Schritt.
- Fehlt die Anmeldung beim Tracker, bricht `oxo` ab und nennt den Schritt, der sie herstellt.

### Abnahme

1. In einem Test-Repo mit GitHub als Backend legt `/shape` ein Epic mit Feature und Stories an;
   sie erscheinen in GitHub als Sub-issues mit Typ.
2. `oxo status`, `oxo next` und die Karte in Orca zeigen diese Einträge.
3. Ein Lauf baut eine Story; danach ist ihr Issue mit „completed“ geschlossen. Im Modus PR schließt
   es erst beim Merge.

### Ausschlüsse

- Umzug bestehender Einträge zwischen Backends; kommt als eigene Arbeit.
- Weitere Tracker wie Jira; sie kommen als weitere Adapter hinter denselben Vertrag.
- Der Setup-Wizard, der Backend und Anmeldung einrichtet; bis dahin trägt der Nutzer das Backend in
  `.oxolotl/oxolotl.json` ein.

### Entscheidungen des Nutzers

2026-11-30:

- Ein Backend je Projekt für alle Typen, keine Mischung je Typ, damit nichts synchronisiert werden
  muss.
- Beim Status gewinnt GitHub, damit Teams ihren gewohnten Ablauf behalten.
- Schließen ist einstellbar, Standard ist `oxo`.
- Abbildung nativ, wo GitHub eine Funktion hat.
- Die Oberfläche ist gleichwertig; erst dann ist der Tracker ein vollständiges Backend.
- Teil von Release 1; npm-Paket und Katalog-Eintrag warten auf dieses Feature.

### Entscheidungen beim Schnitt

2026-11-30, nach einem zweiten Interview über `/shape`:

- Konfiguration: `"work": {"tracker": "github"}` in `.oxolotl/oxolotl.json`. Das Repo kommt aus dem Remote
  `origin`, damit keine zweite Angabe veralten kann. Ohne GitHub-Remote `origin` bricht `oxo` ab
  und nennt den Schritt.
- ID eines Issue-Eintrags: `#<nummer>`, numerisch sortiert. `oxo add` nimmt `<name>` nur lokal,
  bei GitHub entfällt es; die Ausgabe nennt die neue ID. `oxo move <id> --parent <id>` hängt einen
  Eintrag um; die ID bleibt, lokal wandert die Datei mit ihrem Namen unter den neuen Eltern-Eintrag.
- Zugang: HTTPS mit `fetch`, Token aus `GITHUB_TOKEN`, sonst aus `gh auth token`. Fehlt beides,
  bricht `oxo` ab und nennt `gh auth login`. Das Plugin braucht so keine npm-Pakete.
- Modus PR: Den PR öffnet der Nutzer mit dem Agenten; ein Lauf öffnet keinen PR. `oxo` listet die
  gelieferten Einträge des Branches, deren Issue offen ist, und der Skill `oxolotl` lässt den
  Agenten je Eintrag `Closes #<n>` in den PR schreiben.
- Oberfläche: Die Karte eines Projekts mit Issue-Tracker hat einen Knopf „Neu laden“ und eine
  Auswahl für das automatische Neuladen (aus, 5, 10, 30, 60 s; Standard 30 s), gespeichert je
  Projekt und Nutzer im Plugin, nicht in `.oxolotl/oxolotl.json`, weil es kein Teamwissen ist. Bei lokalem
  Work Store sind beide unsichtbar. Bewusst ohne Entwurf (Entscheidung des Nutzers). Eigene
  Änderungen über `oxo` erscheinen sofort.
- Read-Hook: `oxo debts --path` liest die Schulden aus einem Zwischenspeicher unter `.git/`, der
  höchstens 60 s alt ist; Schreibvorgänge über `oxo` erneuern ihn. `status`, `next`, `show` und
  alle übrigen Befehle lesen GitHub direkt.
- `oxo remove` löscht das Issue. Fehlt dafür das Recht, bricht `oxo` ab und nennt als
  Alternative, das Issue mit „not planned“ zu schließen.
- Prüfung: `npm run verify` testet den Adapter offline gegen einen gefälschten HTTP-Transport mit
  Beispielantworten. Die Abnahme oben prüft der Nutzer in einem privaten Wegwerf-Repo (Story
  `040-acceptance`). Läufe fassen kein echtes GitHub an.
- `commit` und `uncommitted` des Vertrags bleiben bei GitHub leer: Jede Änderung liegt sofort im
  Tracker.

### Schnitt

Geschnitten am 2026-11-30, nachdem `release-1/060-work-interface` verifiziert war, und am
2026-12-01 auf Wunsch des Nutzers von neun auf vier Stories verdichtet, um Läufe und Reviews zu
sparen. 010 erhebt die Fakten der API, liest und prüft (`check`); 020 legt an, ändert und
schließt; 030 bringt Karte und Read-Hook-Zwischenspeicher und baut nur auf 010 auf. 040 ist die
Abnahme durch den Nutzer.

Review: Nur 020 trägt `review: required`, weil Fehler dort Issues eines Teams ändern, schließen
oder löschen und keine spätere Story diese Pfade erneut baut. Fehler in 010 zeigen sich beim Bau
von 020 und 030, die darauf aufsetzen; 030 prüft der Nutzer in der Abnahme.

## State

- `src/data/work-store.github/` liest Issues, Eltern und Blocker. `writes.ts` plant und schreibt Änderungen. `native.ts` bildet Typen und Beziehungen ab und löscht Issues.
- `oxo add` ergänzt fehlende Eltern- und Blocker-IDs per Einzellese in `src/data/work-store.github/index.ts`.
- `facts.ts` liest und schreibt den Faktenblock. `edit` und `criterion` erhalten den bestehenden Block.
- `WorkStore.inspect` meldet unlesbare Records für `check`. `BuildFacts.completed` trägt die native Erledigung.
- `work.close` wählt `oxo` oder `pr`. `oxo status --to-close --json` listet PR-Kandidaten vom aktuellen Branch.
- `oxo move --parent` ändert die Elternschaft in beiden Backends. Lokal folgen `blocked_by`, `pays` und `refs` der neuen ID.
- `src/host/plugin-worker/main.ts` bindet den konfigurierten Work Store für Karte, Liste und Läufe. `map.settings` speichert das Aktualisierungsintervall je Projekt.
- `src/data/work-store.github/local.ts` meldet eigene Änderungen an die Karte und hält den 60-s-Zwischenspeicher für `oxo debts --path` unterhalb des gemeinsamen Git-Verzeichnisses.
- `test/cli/github.test.ts` prüft CLI und Plugin-Worker mit dem Offline-Transport in `test/fixtures/github/`. API-Fakten stehen in `docs/github-facts.md`.
