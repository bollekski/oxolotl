---
type: feature
---
# Vertrauliches und fremdes Rohmaterial

## Goal
Rohmaterial trägt Herkunft und Vertraulichkeit, liegt bei Bedarf in einem geschützten Store, erreicht Agenten nur über einen freigegebenen Brief, und ein Audit-Log hält Start, Kontext, Ergebnis und Abnahme eines Laufs fest.

## Addendum

2026-12-02: Restbefunde des Sicherheitsaudits vor Release 1, die nicht vor der Veröffentlichung kommen. Der Schnitt nimmt sie auf:
- Builder kann sich selbst abnehmen (Verdacht): `oxo verified --by` prüft den Aufrufer nicht (`src/logic/work/mark.ts`), und `run advance` liest ProjectContext und vermutlich Step-Vorlagen der Fix-Runde aus dem Worktree, den der Builder ändert (`src/logic/pipeline/advance.ts:119`). Briefs, Steps und Context immer aus dem Start-Checkout lesen, wie der Auto-Merge (`auto-merge.ts:20`); vor dem Auto-Merge prüfen, dass der `verified`-SHA auf dem Run-Branch liegt.
- Ids mit führendem `-` gehen als Werte an Orcas CLI (`src/data/work-store.markdown/place.ts:11`, `runner.orca/index.ts:264`, `:358`); führendes `-` im Segment verbieten.
- `.oxolotl/plugin.oxo` kann den Editor auf einen fremden Projektordner richten (`src/host/plugin-ui/editor-project.ts:31`); nur Ordner annehmen, die Orca als Workspace führt.
- `oxo init` folgt Symlinks beim Kopieren der Skills (`src/host/project-skills/index.ts:50`); Ziele außerhalb des Projekts verweigern.
- GitHub Actions per Tag statt Commit-SHA (`.github/workflows/verify.yml`).
- Der Issue-Cache `.git/oxo-issue-debts.json` schlüsselt mit `sha256(token)`; ein HMAC mit lokalem Salz wäre sauberer.
- Agenten eines Runs laufen mit allen Rechten des Nutzers; Läufe in Containern ohne Host-Credentials (`container-pipeline`) und ein Token nur für Issues.

2026-12-13: Teil von `release-2`. Entscheidung des Nutzers: In release-2 macht oxolotl die Grenzen eines Laufs sichtbar und hält Kontrollaufzeichnungen und Nachweise außerhalb der Schreibrechte des Builders. Isolation je Rolle (Credentials, Netz, Dateisystem) kommt nach release-2. Offen: ob Regeln für zulässige Quellen, Empfänger und Aufbewahrung (Roadmap `docs/software-factory-roadmap.md`, M2 Schritt 1) in release-2 gehören.
