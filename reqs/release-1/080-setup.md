---
type: feature
---
# # Einrichten: Wizard, Skillsets und Chefkarte

## Goal
Ein Nutzer richtet ein Projekt mit einem Befehl oder geführt von seinem Agenten ein (Backend, Skillset, Stufen, Zuordnung der Skills), jedes Work Item nennt den Skill, mit dem es bearbeitet wird, und eine Chefkarte geht bewusst am Prozess vorbei.

## Spec

Geschrieben am 2026-11-30 nach einem Interview mit dem Nutzer über `/shape`. Grundlage: die
Notizen des Nutzers zum nächsten Schritt und seine Idee eines geführten Plugin-Wizards (nicht im
Repo), `north-star.md`, Feature `release-1/070-issue-tracker`. Bewusst mit wenig Zeremonie: Der
Nutzer steht unter Zeitdruck und nimmt technische und Prozessschulden in Kauf.

### Problem

Ein neues Projekt braucht heute Handarbeit: `.oxolotl/oxolotl.json` schreiben, Skills finden, wissen,
welcher Skill wofür taugt. Viele Nutzer arbeiten schon mit einem Skillset wie dem von Matt Pocock
oder Superpowers und wollen es behalten. Ein Onboarding, das das in Minuten erledigt, bringt
Nutzer und damit Beitragende.

### Lösung

Ein Kern, zwei Zugänge:

- Kern: `oxo init` ohne Rückfragen, alles über Flags. Schreibt `.oxolotl/oxolotl.json`, installiert die
  Skills von oxolotl ins Projekt und die Projektdateien des Skillsets. Ein erneuter Aufruf passt
  ein bestehendes Projekt an.
- Geführt: Der Skill `setup` interviewt den Nutzer in einer Agent-Session und ruft am Ende
  `oxo init` mit den gewählten Flags.
- Ohne KI: `oxo init` mit Flags im Terminal (`docs/terminal.md`).

### Anforderungen

- `oxo init [--tracker local|github] [--skillset <name>] [--stages all|none|<n>,...]
  [--map <zweck>=<skill>]...`. Ohne `.oxolotl/oxolotl.json` gelten: lokal, Skillset `oxolotl`, keine
  Stufen. Ein erneuter Aufruf ändert nur die übergebenen Werte.
- `--tracker github` schreibt `"work": {"tracker": "github"}` (Abbildung aus
  `release-1/070-issue-tracker`) und prüft Remote `origin` und Anmeldung wie dort; fehlt etwas,
  bricht `oxo init` ab, schreibt nichts und nennt den Schritt.
- `oxo init` installiert die Skills von oxolotl ins Projekt, für jeden Agenten der Pipeline am
  Ort, an dem dieser Agent Projekt-Skills liest. Der Ort je Agent steht im Adapter, der den
  Agenten kennt.
- Skillset: ein Adapter `skillset.<name>/` hinter `skillset.contract`. Er nennt den Befehl, der
  das Skillset je Agent installiert, die Projektdateien, die es braucht, und eine
  Standard-Zuordnung der Skills. Genau ein Skillset je Projekt. Erste Adapter: `oxolotl`
  (Standard) und `matt-pocock`. Ein weiteres Skillset ist ein weiterer Adapter, ohne Umbau.
- Matt Pocock: oxolotl ersetzt dessen eigenes Setup. Projektdateien: `docs/agents/issue-tracker.md`
  (Arbeit nur über `oxo`, nie direkt im Tracker), `docs/agents/domain.md` (ein Kontext) und ein
  Block `## Agent skills` in `CLAUDE.md`, falls es existiert, sonst in `AGENTS.md`. Keine
  Triage-Labels.
- Zuordnung: `skills` in `.oxolotl/oxolotl.json` bildet Zwecke auf Skills ab. Zwecke: `raw-epic`,
  `raw-feature`, `cut`, `story`, `bug`, `verify`, `review`, `fix`, `stage-1` bis
  `stage-6`. Beispiel Matt Pocock: `story: implement`, `bug: diagnosing-bugs`,
  `raw-feature: grill-me`, `verify: code-review`, `stage-1: grill-with-docs`.
- Fakt `skill: <name>` an einem Work Item, ein Wert. Gesetzt beim Schnitt über
  `oxo add --skill` oder `oxo set`; was dort steht, entscheidet der Agent beim Schnitt mit dem
  Nutzer, die Zuordnung liefert nur den Vorschlag. Der Fakt am Item schlägt die Zuordnung.
- `oxo show` und `oxo next` nennen den wirksamen Skill und seine Herkunft (Item oder Zuordnung).
- Ein Lauf ruft den wirksamen Skill: Build und Fix den des Items, Verify den von `verify`. Ohne
  Skill bleibt der Brief wie heute.
- Skills von oxolotl, englisch:
  - `setup`: fragt nacheinander Backend, Skillset und Stufen, je mit Empfehlung; prüft
    Voraussetzungen (Agent-CLI, Anmeldung bei GitHub) und nennt den fehlenden Schritt;
    installiert ein Skillset erst nach Zustimmung; ruft `map-skills`; endet mit `oxo init`.
  - `map-skills`: liest die Skills des installierten Skillsets, schlägt je Zweck einen vor und
    schreibt die bestätigte Zuordnung über `oxo init --map`. Taugt auch für ein Skillset ohne
    eigenen Adapter.
  - `override` (Chefkarte): erledigt den Auftrag direkt in der Session, ohne Work Item, Lauf und
    Stufenprüfung. Die Gates aus `verify` laufen trotzdem. Spur ist nur der Commit mit dem
    Präfix `override:`.
- `docs/terminal.md`, verlinkt aus dem README: Installation per npm, `oxo init`, Arbeit mit einem
  Agent-CLI und `oxo` ohne Orca. Mehr nicht.

### Abnahme

Der Nutzer richtet sein Projekt anydepend mit `/setup` ein (lokal, Matt Pocock) und legt dort
die erste Anforderung an.

### Ausschlüsse

- Ein eigener Wizard für das Plugin; der Projekt-Wizard prüft selbst, was er braucht.
- Eine Aktion in Orca, die `/setup` startet; der Nutzer öffnet eine Agent-Session und tippt
  `/setup` (bewusste Schuld).
- Eine Eingabemaske, eine Denk-Animation, der Begriff „ai-guided“.
- Jira, Agenten über SSH, der Adapter für Superpowers.
- Anpassen von Stufe 7 über das Backend hinaus.

### Entscheidungen des Nutzers

2026-11-30:

- Ein Wizard für das Projekt, ein Kern `oxo init`, zwei Zugänge.
- Fragen: Backend, Skillset, Stufen. Größe und Risiko kommen aus Stufe 2 oder von Hand.
- Skills an Work Items, beim Schnitt gesetzt; Skillsets austauschbar; ein Skill baut die Zuordnung.
- Chefkarte als Skill `override`, Spur nur im Commit.
- Wenig Zeremonie, grober Schnitt, keine Entwürfe; Schulden werden in Kauf genommen.

### Schnitt

2026-11-30: 010 Kern, 020 Skillsets und Skills an Items, 030 die geführten Skills, 040 Abnahme
durch den Nutzer.

## State

- `oxo init` richtet Tracker, Stufen und Skillset ein. `--map` ändert einzelne Zuordnungen in `.oxolotl/oxolotl.json`.
- `ProjectInitialization.prepareInitialization` liest die Einstellung. `src/host/cli/init.ts` und `skillsets.ts` richten die Skills und Projektdateien ein, dann speichert der Settings-Adapter.
- `src/logic/skillset.contract/` definiert Standard-Zuordnungen, Projektdateien und Installationshinweise. Die Adapter liegen in `skillset.bundled/` und `skillset.matt-pocock/`.
- `oxo add --skill` und `oxo set <id> skill <name>` speichern den Skill. `show` und `next` liefern `effectiveSkill` mit `name` und `source`.
- `src/logic/pipeline/brief.ts` nutzt den Item-Skill für Build und Fix und die Zuordnung für Verify. `Runner.skillInvocation` liefert die Syntax des Agenten.
- `test/cli/skillsets.test.ts` prüft das Setup über die gebaute CLI. `docs/terminal.md` zeigt den Einstieg.
- Geführte Skills in `skills/setup/`, `skills/map-skills/` und `skills/override/`. `test/skills/skill.test.ts` prüft ihre Installation per CLI und die genannten oxo-Befehle.

### Addendum

2026-12-01: Die Aktion in Orca, die `setup` startet, kommt mit dem Operator in
`release-1/087-project-stages/030-settings-tab` (Knopf „Einrichten“). Bis dahin gilt der
Ausschluss.
