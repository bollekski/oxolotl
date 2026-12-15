---
type: story
refs: [docs/domain-model.md, docs/evolution.md, docs/orca-facts.md]
review: required
built: e6bed408768d85505df678cc6dfee4123c29a718
verified: 35d5da543dd3cfeb5a36221035cc2cee2b81dc31 review
---
# Laufbericht mit Kosten

## Goal
Der Betreiber liest nach einem Lauf je Work Item im Bericht nach, was geliefert wurde und welchen Aufwand jeder Schritt hatte: Tokens, Kosten und Dauer, zugeordnet zu Schritt, Rolle, Agent, Modell und Effort.

## Context
Heute:
- `docs/domain-model.md` („Runs“): Der Bericht `.oxolotl/runs/<id>.md` liegt im Checkout des Laufs und hält die Befunde des Verifiers. Nur `run defer` (`src/logic/pipeline/defer.ts`) hängt einen Endbericht an: offene Kriterien mit ihrer `unmet`-Zeile, Fix-Runden und Tasks.
- Die übrigen Abschlusswege schreiben keinen Bericht. `run advance` (`src/logic/pipeline/advance.ts`) meldet `done`. Eine Pipeline ohne Verify-Schritt endet nach ihren Tasks, ohne `oxo` aufzurufen. Stoppt der Nutzer an einem Entscheidungspunkt (`no_progress`, `limit_reached`), beendet der Coordinator den Lauf laut `src/logic/pipeline/coordinator-brief.ts` ebenfalls ohne `oxo`-Aufruf. Auf diesen Wegen braucht der Coordinator-Brief einen Aufruf, der den Endbericht schreibt.
- Messwerte gibt es im Code noch nicht. Der `Runner`-Contract (`src/logic/runner.contract/index.ts`) liefert keine, und `RunTask` trägt keine Zeitstempel. `docs/orca-facts.md` kennt einen Fakt: Eine claude-Session schreibt `usage` je Antwort in `~/.claude/projects/<project>/<session-id>.jsonl`. codex legt Sitzungen als `~/.codex/sessions/<yyyy>/<mm>/<dd>/rollout-*.jsonl` ab (gesehen 2026-12-04, Inhalt nicht gemessen). Wie der Runner eine Task ihrer Agent-Session zuordnet, ist offen. Die Story misst das zuerst und hält es in `docs/orca-facts.md` fest.
- `docs/evolution.md` („Retrospective“) braucht diese Werte je Schritt. `evolution/050-candidate-measures` wartet auf diese Story.

Der Runner liefert die Messwerte hinter `runner.contract`. Die Namen claude und codex stehen nur in `runner.orca` und dessen Doku (AGENTS.md, „Technology neutrality“).

Entscheidungen des Nutzers vom 2026-12-04:
- Eine große Story, bewusst nicht geschnitten. Sie ist größer als eine Session. Empfohlene Reihenfolge: Abschlusswege, dann Fakten messen, dann Messwerte.
- Kosten stehen nur dort, wo der Agent sie selbst meldet. oxolotl rechnet Tokens nicht in Kosten um; das übernimmt später das Feature `project-stats`.
- claude und codex liefern echte Werte. Jeder andere Agent zeigt „nicht verfügbar“.

## Acceptance criteria
- [x] Endet ein Work Item auf einem dieser Wege, steht danach ein Endbericht des Items in `.oxolotl/runs/<id>.md` im Checkout des Laufs, der den Weg nennt: `run advance` meldet `done`; alle Tasks einer Pipeline ohne Verify-Schritt sind fertig; der Nutzer stoppt an einem Entscheidungspunkt; `run defer`.
  - evidence: Review: end-report.ts schreibt den Endbericht bei advance done, run finish tasks_completed/stopped und run defer mit dem Weg in „Ended by“; test/cli/run-through.test.ts, test/cli/run.test.ts und test/logic/run-start.test.ts prüfen die Wege und den Coordinator-Brief.
- [x] Der Endbericht zeigt jedes Kriterium des Items mit seinem Häkchen und seiner Urteilszeile (`evidence`, `unmet`, `n/a`, `overruled`), dazu die Fix-Runden und die Tasks. Die Befunde des Verifiers über dem Endbericht bleiben erhalten; ein späterer Abschluss ersetzt nur den Endbericht.
  - evidence: Review: criterionLines zeigt Häkchen und evidence/unmet/n/a/overruled; withEndReport ersetzt nur den markierten Endbericht unter den Befunden; test/logic/run-defer.test.ts und die CLI-Tests prüfen es.
- [x] `docs/orca-facts.md` hält gemessen, mit Version und Datum, fest, wo claude und codex Tokens, Kosten und Zeit einer Session ablegen und wie der Runner eine Task ihrer Session zuordnet.
  - evidence: Review: docs/orca-facts.md, Abschnitt Task usage, Orca 1.4.290, claude 2.1.336, codex 0.173.0, 2026-12-04: Ablage von Tokens, Kosten, Zeit und Zuordnung über Task- und Dispatch-ID; Review ergänzte, dass codex-Input Cache-Lesungen enthält.
- [x] Der Endbericht zeigt je ausgeführter Task eine Zeile mit Schritt, Rolle, Agent, Modell, Effort, Tokens (Eingabe, Ausgabe, Cache), Kosten und Dauer, jede Zahl mit Einheit. Jede Task einer Fix-Runde (`fix-<n>`, `<verify step>-<n>`) steht in einer eigenen Zeile.
  - evidence: Review: taskLine zeigt Schritt, Rolle, Agent, Modell, Effort, Input/Output/Cache in tokens, Kosten in USD und Dauer in ms; test/logic/run-defer.test.ts prüft je eine Zeile für fix-1, verify-1, fix-2 und verify-2.
- [x] Fehlt ein Wert, weil der Agent ihn nicht meldet oder der Runner die Session nicht findet, steht an seiner Stelle „nicht verfügbar“ mit dem Grund, und die übrigen Werte der Zeile stehen trotzdem.
  - evidence: Review: Measured trägt je Wert einen Grund; show schreibt „nicht verfügbar (<Grund>)“, die übrigen Werte bleiben; test/logic/run-defer.test.ts und der codex-Schritt des echten Laufs zeigen es.
- [x] In einem echten Lauf mit einem claude- und einem codex-Schritt zeigt der Endbericht für beide Schritte Tokens und Dauer als Zahlen. Die Evidence nennt den Lauf und den Bericht.
  - evidence: Review: Lauf run_f54a23c82500, Bericht .oxolotl/runs/app-shell/010-head-and-pages.md im Checkout /tmp/oxolotl-run-report-final-run_f54a23c82500: codex-build und claude-review mit Tokens und Dauer als Zahlen; taskExecutions nach dem Review-Fix nachgerechnet (codex Input 108161 tokens).
- [x] `npm run verify` ist grün.
  - evidence: Review: npm run verify grün nach dem Fix: Build, tsc, Biome, Vitest 94 Dateien, 1172 Tests.
