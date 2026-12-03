---
type: feature
first_delivered: true
---
# Größenskala und Risiko

## Goal
Ein Projekt trägt optional eine Größe von xs bis xxl und ein Risiko; die Größe schlägt Stufen und Factory vor, das Risiko setzt überschreibbare Gates für Review, Abnahme und Merge.

## Spec

Geschrieben am 2026-11-23 nach fünf Fragerunden und der Abnahme durch den Nutzer. Grundlage:
`docs/domain-model.md` (ProjectContext, Stufen 1 bis 6), ADR-0009, `docs/components.md` („Project settings“).

### Problem

Jedes Projekt läuft heute gleich tief und mit denselben Prüfungen, ob Getränke-App oder SaaS.
Der Nutzer will Prozesstiefe und Strenge am Projekt ausrichten, ohne dass ihn eine Skala zu etwas
zwingt.

### Lösung

Zwei getrennte Achsen in `.oxolotl/oxolotl.json`, beide optional und von Hand setzbar. Die Größe liefert
Vorschläge für Stufen und Factory; was ein Projekt durchläuft, wählt der Nutzer in
`project-stages`. Das Risiko liefert Default-Gates, die der Nutzer je Gate überschreibt.

### Anforderungen

- `.oxolotl/oxolotl.json` nimmt optional `size` (`xs | s | m | l | xl | xxl`), `risk` (`low | medium | high`), `sizing` (Verweis auf den Sizing-Record) und `gates` auf; `risk` gilt auch ohne `size`.
- `check` meldet einen ungültigen Wert in `size`, `risk` oder `gates` als Fehler.
- `check` warnt, wenn der Arbeitsbaum mehr Epics oder Features hat als die Richtwerte der gesetzten Größe; die Größe bleibt unverändert.
- `status` zeigt Größe und Risiko, ohne Werte „ohne Größe“; `status --json` trägt `size`, `risk`, die vorgeschlagenen Stufen, die Factory-Empfehlung, die wirksamen Gates mit Herkunft (Default oder Override) und die Wachstumswarnung, bei gleicher `schemaVersion`.
- Stufen- und Factory-Vorschlag folgen der Größe nach der Tabelle unten.
- Die wirksamen Gates folgen dem Risiko nach der Tabelle unten; ohne `risk` gilt `medium`.
- `gates` in `.oxolotl/oxolotl.json` überschreibt einzelne Gates je Risikostufe, etwa `gates: {medium: {merge: auto}}`; eine Pipeline-Datei darf ein eigenes `gates` tragen, das für sie vorgeht.
- Ein Lauf hält die wirksamen Gates ein: `two-axis` plant ein Review mit beiden Achsen durch eine andere Rolle als den Builder; `merge: auto` merged den Lauf-Branch nach erfüllten Gates, `human` wartet auf die Merge-Freigabe.
- `docs/size-scale.md` nennt je Größe Anker und Richtwerte, die Fragen, die eine Stufe kippen (Nutzer, Zahl der Nutzer, Plattformen, Integrationen, Geld, sensible Daten), und die Risikofaktoren.

### Größe

| `size` | Anker | Richtwert höchstens | Stufen-Vorschlag | Factory |
| --- | --- | --- | --- | --- |
| `xs` | Getränke-App für den Ausschank | 0 Epics, 3 Features | 1–3 | nein |
| `s` | CLI-Werkzeug für eine Person | 1 Epic, 8 Features | 1–3, 5 | Urteil des Nutzers |
| `m` | Persönliches Organisationssystem aus mehreren Apps | 5 Epics | 1–6 | ja |
| `l` | Kunden-Web-App mit mehreren Rollen und 2–3 Integrationen | 15 Epics | 1–6 | ja |
| `xl` | SaaS mit vielen Kunden und Satelliten-Apps | 40 Epics | 1–6 | ja |
| `xxl` | Netflix | keine Grenze | 1–6 | ja |

Die Größe ist ein Urteil an den Ankern; Richtwerte, Deployables und Integrationen belegen es im
Sizing-Record. Bei vagem Input trägt der Record einen Wert und die Annahmen, auf denen er steht.
Wächst ein Projekt, löst eine neue Sizing-Entscheidung die alte ab.

### Gates

| `risk` | `review` | `merge` |
| --- | --- | --- |
| `low` | `verify` | `auto` |
| `medium` | `two-axis` | `human` |
| `high` | `two-axis` | `human` |

- `review`: `verify` prüft die Akzeptanzkriterien durch den Verifier der Pipeline; `two-axis` fügt ein Code-Review hinzu, das Projektregeln und Spec getrennt prüft.
- `merge`: wer den Lauf-Branch in den Standardbranch bringt.

### Entscheidungen des Nutzers

- Größe und Risiko sind getrennte Achsen; das Risiko hat drei Stufen, begründet über Faktoren
  im Record.
- Alles ist optional: Stufen frei wählbar oder ausgelassen, Größe und Risiko von Hand oder
  KI-gestützt in Stufe 2.
- Größe und Risiko gelten für das ganze Projekt.
- Der Skill der Stufe 2, das Feld `stages`, die Stufenauswahl und die Oberfläche für `size`,
  `risk` und `gates` gehören zu `project-stages`; die Freigabe des Sizing-Records zu `approvals`.
- Gates bedienen sich einfach: ein Ort für Overrides je Projekt, jeder Wert überschreibbar.
- Keine neue ADR: Ort und Form der Overrides sind leicht umkehrbar.

### Eigene Entscheidungen

- Anker für `s` und `l`.
- Ungültige Werte sind ein Fehler von `check`, keine Warnung.
- `status --json` nennt je Gate die Herkunft.
- `merge: auto` ändert die Regel aus `release-1/040-story-run`, nach der jeder Merge beim Nutzer
  liegt: Sie gilt künftig nur noch, wo `merge: human` wirkt.

### Testentscheidungen

- Die gebaute CLI über Fixture-Projekte: `oxo status --json` und `oxo check` mit
  Snapshot-Tests, wie in `release-1/020-work-core`. Deckt Werte, Vorschläge, wirksame Gates,
  Overrides und Wachstumswarnung ab.
- `logic/pipeline` gegen ein Fake von `runner.contract`, wie in `release-1/040-story-run`:
  Review-Step bei `two-axis`, Merge bei `auto`,
  Warten bei `human`.

### Außerhalb

- Risiko je Epic oder Feature.
- Der Skill der Stufe 2 und jede Oberfläche (`project-stages`).
- Automatischer Größenwechsel.
### Addendum

2026-11-30, Interview mit dem Nutzer über `/shape` zusammen mit `release-1/080-setup` und
`release-1/087-project-stages`:

- Kommt in Release 1. Die Einstellungen heißen nach `release-1/050-publish/005-settings-json`
  `.oxolotl/oxolotl.json`.
- Das Gate `acceptance` entfällt, weil Freigaben zurückgestellt sind (Feature `approvals`).
  Fachliche Abnahme bleibt ein Kriterium mit `ready-for-human`.
- Die Anzeige von Größe, Risiko und Gates kommt als Tab „Einstellungen“ in
  `release-1/087-project-stages`; den Skill der Stufe 2 liefert ebenfalls dieses Feature.
- Wenig Zeremonie, grober Schnitt: 010 Werte, `check` und `status`; 020 Gates im Lauf.

## State

- `src/logic/scale/` berechnet die Gates je Pipeline mit Projekt- und Pipeline-Overrides.
- `src/logic/pipeline/` plant bei two-axis einen Review-Task vor dem letzten Verify und wiederholt ihn nach einem Fix. `skills.review` liefert optional den Skill.
- `run advance` merged bei auto aus dem Lauf-Worktree, sobald alle Aufgaben abgeschlossen und die Verify-Urteile committed sind.
- `test/logic/run-gates.test.ts` prüft die Gates mit einem Fake von runner.contract. `test/cli/run-through.test.ts` prüft den Merge mit Git.
