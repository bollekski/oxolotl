---
type: feature
blocked_by: [release-1/010-scaffold]
first_delivered: true
---
# Requirements-Kern

## Goal
Ein Nutzer oder Agent sieht über die CLI den Baum der Arbeit mit abgeleiteten Dimensionen, die Frontier und die Befunde von `check`, und Builder und Verifier setzen ihre Fakten.

## Spec

Geschrieben am 2026-11-23 nach fünf Fragerunden und der Abnahme durch den Nutzer. Grundlage:
Epic `release-1`, Umfang Punkt 1, ADR-0009, `docs/components.md`, `docs/domain-model.md`.

### Problem

Das Domain Model v2 legt fest, welche Fakten gespeichert und welche abgeleitet werden, aber
nichts liest sie. Ohne Kern gibt es keine Karte und keinen Lauf, denn beide entscheiden über die
abgeleitete delivery einer Story.

### Lösung

Die Komponenten `work`, `work-store.markdown`, `document-store.markdown` und
`project-settings.yaml` hinter der CLI. Die CLI gibt jedes Ergebnis für Menschen in en oder de
aus und mit `--json` als versionierten Contract, beschrieben in `docs/cli-json.md`.

### Anforderungen

- `oxo status [--json]` zeigt den Baum aus Epic, Feature, Story, Bug, Todo und Schuld mit delivery, maturity, progress, blocked und disposition.
- `oxo next [--json]` zeigt die Frontier.
- `oxo check [--json]` nennt jeden Fehler und jede Warnung mit Datei und Ursache, Exit 1 bei einem Fehler.
- `oxo built <id>` setzt `built` auf den Commit, `oxo verified <id> --by <verifier>` setzt `verified`; beide lassen unbekannte Schlüssel und den Body unverändert.
- Der Work Store liegt unter dem Pfad aus `work` in `oxolotl.yaml`, Vorgabe `reqs/`, im Layout: ID ist der Pfad ohne `.md`, Kinder im gleichnamigen Ordner, `bugs/`, `todos/` und `debt/` reserviert.
- `refs` lösen gegen Dokumente unter `docs/` und Entscheidungen unter `docs/adr/` auf.
- Jede `--json`-Ausgabe trägt `schemaVersion` (Start 1); `docs/cli-json.md` beschreibt jedes Feld; Snapshot-Tests schützen das Schema.
- Texte für Menschen gibt es in en und de mit gleichen Schlüsseln; die Sprache folgt der Umgebung des Nutzers.

### Entscheidungen des Nutzers

- Layout wie bisher, Pfad konfigurierbar, Vorgabe `reqs/`.
- `built` und `verified` per CLI. Häkchen und die Zeilen `evidence`, `unmet`, `n/a`,
  `overruled` schreibt der Verifier selbst in die Datei; `check` prüft ihr Format.
- `approved` wird nur durchgereicht: delivery reicht bis `verified`, maturity kennt `raw` und
  `cut`. Der Contract nennt `accepted` und `specified` schon, damit Freigaben ohne Umbau kommen.
- Todos und Schulden werden gelesen und gezeigt, Debt-Trigger kommen später.
- Texte en und de.

### Eigene Entscheidungen

- Frontier: offene Story, offener Bug und Todo ohne `due` oder mit erreichtem `due`, nicht
  blockiert, disposition weder `needs-triage` noch `needs-info` noch `wontfix`, auch geerbt.
  Schulden nie.
- `check` meldet in Release 1: unbekanntes Ziel in `blocked_by` oder `refs`, Zyklus über
  `blocked_by`, Häkchen ohne `verified`, unbekannte Zeilenpräfixe unter einem Kriterium,
  Schuld ohne `trigger` oder mit `read` ohne `paths` (Fehler); mehr als zehn Kriterien
  (Warnung).
- `built` und `verified` nehmen ohne `--sha` den Commit von `HEAD`.

### Testentscheidungen

- Höchste Naht ist die CLI: Snapshot-Tests ihrer `--json`-Ausgabe über Fixture-Projekte decken
  Store, Dokumente, Dimensionen, `check` und Frontier zusammen ab.
- Regeln der Ableitung, die viele Fälle haben (delivery, blocked), testet `logic/work` zusätzlich
  gegen seinen Contract.

### Nicht im Umfang

- Freigaben setzen oder prüfen, Suche in Dokumenten, Debt-Trigger, entfernte Quellen,
  Schreiben außer `built` und `verified`.

## State

- `src/data/work-store.contract/`: `WorkStore.list()`, `debts()`, `setFact(id, UnitFact, value)`; `StoredWorkItem` = `StoredContainer` | `StoredUnit` (`built`, `verified`, `criteria` with `notes`) | `StoredTodo` (`due`, `done`), each with `file` relative to the project root, `blockedBy`, `refs`, own `disposition`; `StoredDebt` with `debtTriggers`, `debtSizes`, `debtStates`; `WorkStoreError`.
- `src/data/work-store.markdown/`: `createMarkdownWorkStore({ projectDir, workDir })`; `layout.ts` (`StoreRoot`) walks the work store folder (`bugs/`, top-level `todos/`, `debt/` only through `listDebts`), `setScalar`; `item.ts`, `debt.ts`, `frontmatter.ts`.
- `src/data/project-settings.contract/` and `project-settings.yaml/`: `createYamlProjectSettings({ projectDir })`, `context()` returns `ProjectContext` (`work`, default `reqs`) from `oxolotl.yaml`; `ProjectSettingsError`. `src/data/document-store.contract/` and `document-store.markdown/`: `DocumentStore.resolve(ref)` for `docs/` paths or `ADR-NNNN`.
- `src/logic/work.contract/` and `src/logic/work/`: `createWork(store, documents, today)` with `status()`, `debts()`, `next()`, `check()`, `markBuilt`, `markVerified`; `Finding` = severity, id, file and `FindingSubject`, a union per `FindingRule` with the facts it names (no message text); `FindingOf<R>`.
- `src/host/cli/main.ts`: composition root; `root.ts` `projectRootOf(cwd)` via git, then `work` from the settings; commands `status`, `next`, `check` `[--json]`, `built <id> [--sha]`, `verified <id> --by <v> [--sha]`; a usage error prints the usage on stderr and exits 2, other errors 1; `--help`, `-h` and `help` print the help generated from the command table on stdout and exit 0; JSON schemaVersion 1 in `docs/cli-json.md`.
- `src/host/cli/texts/`: `Texts` and `en` (source) in `en.ts`, `de` in `de.ts`, `messageOf(texts, finding)`, `textsFor(env)` picks by the first non-empty of `LC_ALL`, `LC_MESSAGES`, `LANG`, fallback en. Renderers take `Texts`; JSON always uses `en` messages. Enum values stay English in de, severity is translated. Usage and error messages are English only.
- `skills/oxolotl/SKILL.md`: the agent skill (layout, stored facts, the five commands, verifier protocol), shipped via `files` in `package.json`. `test/skills/skill.test.ts` with `skill-text.ts` (`checkSkill`, `commandsOf`) checks every code call `<binary> <command>` and the frontmatter `name:` against `cliName` and the usage.
- Tests: `test/cli/project.ts` (`cli`, `gitProject(fixture?)`, `fixtureProjects(...)`, `removeProject`); `test/cli/*.test.ts` over fixtures `basic/`, `broken/`, `warned/`, `custom-root/`; `texts.test.ts` with de snapshots `*.de.txt`; `vitest.config.ts` pins `LANG=C.UTF-8`; `test/logic/work.test.ts` with in-memory stores.
- `biome.json` excludes `test/fixtures/**/*.md` and `test/cli/__snapshots__/**`.
