---
type: feature
refs: [docs/domain-model.md]
---
# oxo als einzige Schnittstelle zur Arbeit

## Goal
Agenten, Skills, Läufe und Oberfläche lesen und ändern Work Items und Schulden nur über `oxo`; außer dem Backend kennt kein Teil die Dateien des Work Store, sodass ein zweites Backend ohne Änderung an Skills, Briefs und Oberfläche dazukommt.

## Spec

Geschrieben am 2026-11-30 nach einem Interview mit dem Nutzer über `/shape`. Grundlage:
`north-star.md` („Nothing depends on one technology: not on … one requirement source … or the
file system“), `docs/domain-model.md` („`id` (opaque string)“) und die Notizen des Nutzers zum
nächsten Schritt nach Release 1 (nicht im Repo): „die meisten nutzer arbeiten mit github -> demnach
brauchen wir das als erstes abbild. das könnte zu einem bruch mit ‚`work` liegt immer lokal‘
führen -> das ist in ordnung“ und „natürlich alles sauber abstrahiert und in module unterteilt.“

### Problem

Der Vertrag `work-store.contract` steht schon zwischen Logik und Markdown-Adapter. Er reicht aber
nicht bis zu den Agenten:

- `oxo` kann Einträge lesen, Todos anlegen und einzelne Fakten setzen. Epics, Features, Stories,
  Bugs und Schulden legen Agenten als Markdown-Dateien selbst an und ändern sie dort. Der Skill
  `oxolotl` beschreibt dafür Layout und Frontmatter.
- Die Briefs der Läufe (`src/logic/pipeline/plan.ts`) lassen Builder und Verifier Kriterien in
  `item.file` abhaken, Prüfzeilen schreiben und die Datei committen.
- `StoredFacts` trägt `file`. `agent-focus` erkennt den Eintrag einer Session an seinem Dateipfad.
  Der Plugin-Worker erfährt Änderungen über einen Dateiwächter.

Mit einem Backend ohne Dateien, etwa einem Issue-Tracker, brächen Skills, Läufe und Oberfläche.

### Lösung

`oxo` bietet den vollständigen Weg zum Lesen, Anlegen und Ändern. Skills und Briefs nennen nur IDs
und `oxo`-Befehle. Der Vertrag und alles außerhalb des Markdown-Adapters kommen ohne Dateipfad aus.
Das lokale Format bleibt unverändert; bestehende Projekte laufen ohne Umzug weiter.

### Anforderungen

- Lesen: `oxo` liefert einen einzelnen Eintrag oder eine Schuld mit Titel, Text, Kriterien samt
  ihren Prüfzeilen und allen gespeicherten Fakten, mit `--json` als versionierter Contract.
- Anlegen: `oxo` legt Epic, Feature, Story, Bug und Schuld an, auf oberster Ebene oder unter einem
  Eltern-Eintrag, mit Titel, Text und den Fakten, die der Typ trägt. Die Ausgabe nennt die neue ID.
- Ändern: `oxo` setzt Titel, Text und jeden gespeicherten Fakt eines Eintrags oder einer Schuld,
  verschiebt und löscht sie. Verweise in `blocked_by`, `pays` und `refs` bleiben dabei stimmig,
  wie heute im Vertrag (`move`, `remove`, `renameReferences`).
- Kriterien: `oxo` hakt ein Kriterium ab oder öffnet es und schreibt genau eine Prüfzeile darunter
  (`evidence`, `unmet`, `n/a`). Ein Kriterium mit `overruled`-Zeile bleibt unverändert, und `oxo`
  meldet das.
- Der Skill `oxolotl`, der Skill `shape` und die Briefs der Läufe nennen IDs und `oxo`-Befehle,
  keinen Pfad und kein Layout des Work Store.
- `StoredFacts` und alles außerhalb von `work-store.markdown` kommen ohne `file` aus. `agent-focus`
  erkennt den Eintrag an seiner ID. Der Plugin-Worker erfährt Änderungen vom Backend; der
  Dateiwächter wird ein Teil des Markdown-Adapters.
- Jeder Fehler von `oxo` nennt den Eintrag und den nächsten Schritt.

### Ausschlüsse

- Ein zweites Backend: Feature `release-1/070-issue-tracker`.
- Ein Umzug zwischen Backends (Entscheidung des Nutzers, 2026-11-30).
- Änderungen am lokalen Dateiformat.

### Entscheidungen des Nutzers

2026-11-30:

- `oxo` wird die vollständige Schnittstelle, und ein Issue-Tracker wird ein zweites vollständiges
  Backend; beides gehört zu Release 1.
- Axolotl-Prinzip (`north-star.md`): Die neuen Befehle ersetzen das Dateiformat, das Agenten heute
  kennen müssen. Der Skill `oxolotl` verliert seinen Abschnitt zum Layout.

### Vorschläge

- Vorschlag: Ein Befund von `check` nennt statt `file` die Stelle im Backend; lokal bleibt das die
  Datei. Eine Änderung am JSON-Contract hebt `schemaVersion`.
- Vorschlag: Der Text für Anlegen und Ändern kommt wie bei `oxo todo add` über stdin, damit
  mehrzeilige Specs ohne Quoting durchgehen.
