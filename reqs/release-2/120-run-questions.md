---
type: feature
refs: [docs/evolution.md]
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

## Nachtrag 2026-12-05

Aus dem Video „How Anthropic Actually Uses Claude Code on Their Hardest Problems“ (https://www.youtube.com/watch?v=I2uKGtp57r8), Konzept in `docs/evolution.md` (Three loops, Corrections by people). Der Nutzer sieht darin fast das eigene Design.

- Vorbild der Ansicht: `docs/media/needs-me-reference.png`, eine Liste „Needs you“. Das Bild ist eine Referenz, kein freigegebener Entwurf.
- Format einer Frage nach dem Vorbild: die Frage, ein Satz Kontext, wer fragt (Item und Schritt), eine Empfehlung mit Grund, Optionen mit je einer Zeile Wirkung und Kosten, und „Anders“ mit Freitext, der sagt, was stattdessen geschehen soll. Ein Klick beantwortet die Frage.
- Entschieden: oxolotl zeigt die Fragen eines Projekts. Projektübergreifende Sicht ist Sache des Hosts.
- Entschieden: Die Frage des Coaches der Evolution (promote, reject oder Text) läuft durch dieselbe Liste. Das spart ein Konzept.
- Entschieden: Jede Antwort wird festgehalten. Eine Antwort gegen die Empfehlung ist eine Korrektur, die der Coach liest. Folgt der Nutzer in einer Klasse von Fragen stets der Empfehlung, darf der Coach vorschlagen, dass der Stellvertreter diese Klasse entscheidet; der Nutzer entscheidet den Vorschlag.
- Offen: wie viele Antworten in Folge eine Klasse sicher machen und woran eine Klasse erkannt wird.

## Nachtrag 2026-12-14

Entschieden mit dem Nutzer beim Schnitt von `pa/300-autonomy`:

- Das Mandat ist das eine Konzept für Entscheidungen an Stelle des Nutzers. Der Stellvertreter-Agent
  dieses Features und der PA sind beide Entscheider unter einem Mandat; Rechte, Limits und Widerruf
  gelten für beide gleich (Abschnitt „Mandates" in `pa`). Der Stellvertreter braucht dafür eine
  Bestätigung des Mandats im Projekt, ohne PA.
- Der Vorschlag des Coaches, dass der Stellvertreter eine Klasse von Fragen entscheidet, ist ein
  Vorschlag, das Mandat zu erweitern; der Nutzer bestätigt ihn im Projekt.
- Eine Klasse von Fragen erkennt oxolotl an der Art, die der Fragende markiert (etwa `product`,
  `technical`). Ohne oder mit unklarer Art geht die Frage an den Menschen.
- Ein Widerspruch des Nutzers gegen eine delegierte Entscheidung zählt wie eine Antwort gegen die
  Empfehlung als Korrektur, die der Coach liest.
