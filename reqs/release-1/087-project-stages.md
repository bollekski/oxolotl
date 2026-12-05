---
type: feature
---
# # Stufen 1 bis 6

## Goal
Ein Projekt durchläuft die gewählten Stufen Vorbesprechung, Größe, Factory-Entscheidung, Architektur, Stack und Regelwerk, je Stufe in einer frischen Session mit einem austauschbaren Skill, und erreicht eine Stufe, sobald ihre Records existieren.

## Spec

Geschrieben am 2026-11-30 nach einem Interview mit dem Nutzer über `/shape`, zusammen mit
`release-1/080-setup` und `release-1/085-size-scale`. Grundlage: `docs/domain-model.md`
(Stufen 1 bis 6, ProjectContext), die Spec von `size-scale` vom 2026-11-23.

### Anforderungen

- `stages` in `.oxolotl/oxolotl.json` nennt die Stufen, die das Projekt durchläuft. Ohne `stages` ist
  keine Pflicht, und das Projekt beginnt bei Stufe 7. Gesetzt über `oxo init --stages` oder von
  Hand. `check` meldet einen ungültigen Wert als Fehler.
- Nichts wird gespeichert; eine Stufe ist erreicht, wenn ihre Records existieren. Vorschlag für
  die Records:
  1. Vorbesprechung: Dokument `kind: brief`
  2. Größe: Dokument `kind: sizing` und `size` gesetzt
  3. Factory: eine Entscheidung mit `category: factory` (neuer Wert)
  4. Architektur: mindestens eine Entscheidung `category: architecture`
  5. Stack: mindestens eine Entscheidung `category: stack` und `stack` gesetzt
  6. Regelwerk: `principles` und `verify` gesetzt
- `oxo status` zeigt je gewählter Stufe erreicht oder offen; `oxo next` nennt die erste offene
  Stufe mit ihrem Skill (Zuordnung `stage-<n>` aus `release-1/080-setup`).
- Je Stufe ein eigener Skill von oxolotl, englisch: `stage-brief`, `stage-sizing`,
  `stage-factory`, `stage-architecture`, `stage-stack`, `stage-principles`. Jeder interviewt
  den Nutzer und schreibt den Record seiner Stufe erst nach dessen Okay. Die Zuordnung `stage-<n>` kann
  einzelne Stufen durch einen anderen Skill ersetzen (Skillsets entfallen seit 2026-12-05). Keine eigene Pipeline: Der Nutzer startet je Stufe eine
  frische Session.
- Ein Tab „Einstellungen“ im Editor von oxolotl zeigt nur an: Backend, Stufen mit
  erreicht oder offen, Größe, Risiko, wirksame Gates mit Herkunft und die Zuordnung der Skills.
  Bearbeitet wird über `oxo init` oder die Datei. Bewusst ohne Entwurf (Entscheidung des Nutzers).

### Entscheidungen des Nutzers

2026-11-30:

- Freigaben sind zurückgestellt (Feature `approvals`); eine Stufe ist erreicht, wenn ihre Records
  existieren. Risiko: Schreibt ein Agent einen Record ohne den Nutzer, gilt die Stufe trotzdem als
  erreicht; die Stufen-Skills laufen deshalb nur interaktiv.
- Sechs einzelne Skills statt eines Skills mit Abschnitten.
- Nur eine Mini-Seite, die anzeigt; keine Eingabemaske, keine Entwürfe.
- Wenig Zeremonie, grober Schnitt.

### Außerhalb

- Bearbeiten der Einstellungen in der Oberfläche.
- Eine Pipeline, die Stufen unbeaufsichtigt durchläuft.

### Schnitt

2026-11-30: 010 Kern, 020 die sechs Skills, 030 der Tab.

### Addendum

2026-12-01, Entscheidung des Nutzers ohne Interview, unter Zeitdruck für die Veröffentlichung:

- Der Operator kommt in dieses Feature: eine Agent-Session, die das Plugin mit einem Skill von
  oxolotl startet. Der Skill interviewt den Nutzer und schreibt das Ergebnis erst nach dessen
  Okay. Agent, Modell und Effort des Operators stehen in den Einstellungen des Plugins; ohne Wert
  gelten die Standards einer einzelnen Session.
- Startpunkte: der Knopf „+“ auf der Seite „Pipelines“ mit dem Skill `create-pipeline`; im Tab
  „Einstellungen“ je offene Stufe ihr wirksamer Skill und der Knopf „Einrichten“ mit `setup`.
  Damit startet der Nutzer eine Stufe ohne Terminal, und die bewusste Schuld aus
  `release-1/080-setup` (keine Aktion in Orca, die `/setup` startet) ist bezahlt.
- `create-pipeline` legt mit dem Nutzer Schritte, Reihenfolge, Abhängigkeiten, Fix-Schritt und
  je Schritt Agent, Modell und Effort fest, legt die Schritte unter `.oxolotl/steps/` ab, fügt sie
  zu einer Pipeline unter `.oxolotl/pipelines/` zusammen und endet, wenn `oxo check` sauber ist.
- Eine Oberfläche, die Pipelines oder Einstellungen bearbeitet, ist Nice-to-have; der Operator ist
  der erste Weg (`north-star.md`, Prinzipien).
- Schnitt: `create-pipeline` kommt in 020, Einstellungen und Startpunkte des Operators in 030.
  Keine neue Story.

## State

- `src/logic/stages.contract/index.ts` defines `Stages` and `StageStatus`. Wire `createStages` from `src/logic/stages/index.ts` with project settings and the document store.
- `status --json` version 4 exposes the selected stages and their effective skills as `stages`. Size recommendations use `proposedStages`. `next --json` version 2 exposes the first open stage as `stage`.
- `docs/domain-model.md` lists the records for stages 1 through 6. `test/fixtures/stages` has stages 1, 2 and 4 with the brief stage reached.
- `skills/stage-*/SKILL.md` records each of the six stages interactively and reports the next stage through `oxo next --json`. `skills/create-pipeline/SKILL.md` writes approved files and checks them.
- `oxo init` installs the seven skills and copies `docs/size-scale.md` alongside `stage-sizing`. `test/cli/init.test.ts` and `test/cli/skillsets.test.ts` cover installation and stage mappings.
- `src/host/plugin-ui/settings/page.ts` displays project settings and starts setup or an open stage. The Pipelines page starts `create-pipeline`.
- `src/host/plugin-worker/project-settings.ts` reads the settings view and starts the operator through the runner. `test/plugin-worker/operator.test.ts` covers the launch and its defaults. `test/plugin-worker/project-settings.test.ts` covers the settings and refresh events.
