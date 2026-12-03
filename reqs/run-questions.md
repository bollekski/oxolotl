---
type: feature
blocked_by: [release-1]
---
# Rückfragen aus Runs erreichen den Menschen oder seinen Stellvertreter

## Goal
Braucht ein Run eine Entscheidung, erreicht die Frage den Menschen auch dann, wenn er nicht vor dem Terminal sitzt, oder ein Stellvertreter-Agent entscheidet sie an seiner Stelle, je nach Kritikalität.

## Ausgangslage

Notiert am 2026-11-26 aus einem Fall im Run von Story `release-1/050-publish/006-spike-orca-runtime`. Noch nicht ausformuliert: `/req spec run-questions`.

- Der Worker schrieb seinen Bericht mit „Entscheiden musst du: Soll jemand die Punkte aus dem Code live nachmessen, bevor die Stories 008 und 009 darauf bauen?" in sein eigenes Terminal und meldete `worker_done`. Der Nutzer war nicht am Rechner und hat die Frage nicht gesehen; der Run lief weiter.
- Auch der Coordinator fragt bei `limit_reached` den Nutzer nur in seinem Terminal (`src/logic/pipeline/coordinator-brief.ts`).
- Idee des Nutzers, zwei Wege je nach Kritikalität:
  - eskalieren: Die Frage erreicht den Menschen über einen Kanal außerhalb des Terminals, und der Run wartet, wo die Antwort ihn ändert.
  - Stellvertreter: Ein AI-Agent entscheidet an Stelle des Menschen und hält die Entscheidung fest, damit der Mensch sie später prüfen kann.
- Offen: wer die Kritikalität einstuft, welche Kanäle, ob der Stellvertreter eine Rolle der Pipeline ist, wie ein Worker eine Frage meldet statt sie nur zu schreiben, und wie das Feature `approvals` (Freigaben auf Entscheidungen) dazu steht.
