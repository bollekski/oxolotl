---
type: story
blocked_by: [release-1/070-issue-tracker/010-read-issues]
review: required
built: e1acf8acbf5db68c4d40bf1e2db3f668bf9c4930
verified: c3af9f829493767104834b08d104457f4052f00b review
---
# oxo schreibt Einträge in GitHub Issues und schließt sie bei Lieferung

## Goal
Alle Schreibbefehle von `oxo` wirken in einem GitHub-Projekt auf die Issues (`add`, `todo add`, `edit`, `set`, `unset`, `criterion`, `built`, `verified`, `changes`, `todo done`, `move`, `remove`), sodass ein Lauf eine Story dort anlegen, bauen und verifizieren kann; ist ein Eintrag geliefert, schließt `oxo` sein Issue mit „completed“, im Modus PR nennt `oxo` die Issues, die der PR schließen soll.

## Context
Changes: `src/data/project-settings.contract/index.ts`, `src/data/project-settings.json/context.ts`, `src/data/work-store.contract/index.ts`, `src/data/work-store.github/`, `src/logic/work/add.ts`, `src/logic/work/todos.ts`, `src/logic/work/relocate.ts`, `src/logic/work/history.ts`, `src/logic/work/mark.ts`, `src/logic/work/delivery.ts`, `src/host/cli/main.ts`, `src/host/cli/add.ts`, `src/host/cli/edit.ts`, `src/host/cli/mark.ts`, `src/host/cli/help.ts`, `skills/oxolotl/SKILL.md`, `skills/shape/SKILL.md`, `docs/cli-json.md`, `docs/components.md`, `test/data/`, `test/cli/`, `test/logic/`, `test/skills/skill.test.ts`.

Zusammengelegt am 2026-12-01 aus den Stories `030-create-issues`, `040-edit-issues` und `050-close-on-delivery`, um Läufe zu sparen. Diese Story trägt `review: required`, weil ein Fehler hier Issues eines Teams ändert, schließt oder löscht und keine spätere Story diese Pfade noch einmal baut.

Baut auf `010-read-issues` (Lesen, Anmeldung, Abbildung, Faktenblock, Fakten der API in `docs/github-facts.md`).

Anlegen: Heute verlangt `oxo add <type> <name>` den Namen als letztes Segment der ID; `NewRecordText.name` im Vertrag trägt ihn. `<name>` bleibt lokal Pflicht und entfällt bei GitHub; mit Namen bricht `oxo add` dort ab. Ein Bug ohne Eltern-Eintrag liegt auf oberster Ebene, mit Eltern-Eintrag als dessen Sub-issue.

Ändern: Der Vertrag nennt die Operationen `setText`, `setFact`, `removeFact`, `setCriterion`, `setVerdict`, `checkpoint`, `move`, `remove`, `renameReferences`, `uncommitted`, `commit`. `oxo move <id> --parent <id>` hängt um, die ID bleibt; lokal wandert die Datei mit ihrem Namen unter den neuen Eltern-Eintrag, und `oxo move <id> <to>` bleibt lokal bestehen. `remove` löscht das Issue; fehlt das Recht, bricht `oxo` ab und nennt das Schließen mit „not planned“. `commit` und `uncommitted` tun bei GitHub nichts. `disposition: wontfix` schließt mit „not planned“, `unset disposition` öffnet wieder.

Schließen: Geliefert heißt wie lokal `built` ohne `review: required`, oder `verified`. Schließen ist je Projekt einstellbar, Standard `oxo`. Im Modus PR öffnet der Nutzer den PR mit dem Agenten, ein Lauf öffnet keinen; `oxo` listet die gelieferten Einträge, deren Issue offen ist und deren Commit (`built` oder `verified`) auf dem aktuellen Branch, aber nicht auf dem Standardbranch liegt.

Vorschlag: Die Einstellung heißt `"work": {"tracker": "github", "close": "oxo" | "pr"}`; die Liste gibt ein Schalter eines vorhandenen Befehls aus, etwa `oxo status --to-close`. Der Builder wählt die Form, die keinen neuen Begriff einführt.

## Acceptance criteria
- [x] Gegen den gefälschten Transport legt `oxo add story --parent #<n> --blocked-by #<m> --refs docs/x.md --json` ein Issue mit Typ story als Sub-issue unter `#<n>` an, mit Abhängigkeit zu `#<m>` und `refs` im Faktenblock, und gibt `{"id": "#<neu>"}` aus. Epic, Feature, Bug, Schuld und `oxo todo add` legen ihre Issues ebenso an, ohne Issue Types mit Label.
  - evidence: test/cli/github.test.ts legt Story mit Issue Type, Eltern-Issue, Blocker und refs an und Epic, Feature, Bug, Schuld und Todo mit Labels; Review bestätigt writes.ts create.
- [x] `oxo add` mit `<name>` bricht in einem GitHub-Projekt mit Exit 2 ab und sagt, dass der Name entfällt; lokal bricht es ohne `<name>` ab wie heute. Ein fehlender Eltern-Eintrag oder ein unzulässiger Typ legt kein Issue an.
  - evidence: test/cli/github.test.ts prüft Exit 2 mit Namenshinweis und keine Anlage bei fehlendem Eltern-Issue oder unzulässigem Typ; test/cli/add.test.ts das lokale Namensargument.
- [x] `oxo edit` ändert Titel und Text und lässt den Faktenblock unverändert; `oxo set` und `oxo unset` schreiben jeden Fakt dorthin, wo die Abbildung ihn hält (`blocked_by` als Abhängigkeiten, `wontfix` als Schließen mit „not planned“, die übrigen in den Faktenblock).
  - evidence: test/cli/github.test.ts prüft den unveränderten Faktenblock nach edit sowie set und unset von blocked_by, disposition wontfix und Faktenblock-Fakten.
- [x] `oxo criterion` hakt die Checkbox ab und schreibt genau eine Prüfzeile darunter, ein `overruled`-Kriterium bleibt mit Exit 1 unverändert; `oxo built`, `oxo verified`, `oxo changes` und `oxo todo done` schreiben ihre Fakten wie lokal.
  - evidence: test/cli/github.test.ts prüft eine Prüfzeile, das unveränderte overruled-Kriterium mit Exit 1 und die Fakten von built, changes, verified und todo done.
- [x] `oxo move #<n> --parent #<m>` hängt das Sub-issue um; lokal verschiebt `oxo move <id> --parent <id>` die Datei samt Kindern, Verweise folgen. `oxo remove #<n>` löscht das Issue und listet verbliebene Verweise; ohne Recht Exit 1 mit dem Hinweis auf „not planned“.
  - evidence: test/cli/github.test.ts prüft Umhängen, Löschen mit Verweisen, den not-planned-Hinweis und jetzt auch, dass ein Issue mit Sub-issues bleibt; test/cli/edit.test.ts den lokalen Umzug.
- [x] Schlägt ein Aufruf mitten in einer Änderung aus mehreren Aufrufen fehl, meldet `oxo` das schon Geschriebene und den Schritt, der den Rest nachholt.
  - evidence: test/cli/github.test.ts unterbricht Blocker-Schreiben und Schließen, prüft die gemeldeten Schritte und holt den Rest nach.
- [x] Im Modus `oxo` (Standard) schließt `oxo built` ohne `review: required` das Issue mit „completed“, mit `review: required` erst `oxo verified`; `oxo changes` schließt nicht. Im Modus PR bleiben die Issues offen, und `oxo` nennt mit `--json` die gelieferten Einträge des Branches mit offenem Issue, ohne die schon auf dem Standardbranch. Ein unbekannter Wert für das Schließen oder diese Einstellung in einem lokalen Projekt bricht mit Datei, Wert und nächstem Schritt ab.
  - evidence: test/cli/github.test.ts prüft completed nach Lieferung, offene Issues und Commit-Auswahl von status --to-close sowie Abbrüche für ungültiges work.close.
- [x] Die Skills `oxolotl` und `shape` beschreiben `oxo add` für beide Backends ohne Pfad oder Layout, `oxolotl` zusätzlich `Closes #<n>` im Modus PR; `test/skills/skill.test.ts` läuft, und `npm run verify` läuft grün.
  - evidence: Skills oxolotl und shape beschreiben add für beide Backends, oxolotl Closes im Modus PR; npm run verify grün mit 1081 Tests einschließlich test/skills/skill.test.ts.
