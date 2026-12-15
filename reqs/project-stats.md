---
type: feature
blocked_by: [release-1/030-map]
first_delivered: true
---
# Statistiken und Termine

## Goal
Der Nutzer sieht in Orca Kennzahlen seines Projekts, etwa Durchsatz, Fix-Runden und Kosten, und seine Termine neben der Karte.

## Context
Entscheidung des Nutzers vom 2026-12-15: Das Feature bleibt. Vom Feature `price-table` kommt nur mit, was die Kosten in der Statistik brauchen; der Rest entfällt, auch der Knopf mit dem Recherche-Agenten für aktuelle Preise.

- Anlass für die Berechnung: Von 64 Schritten in den Berichten unter `.oxolotl/runs/` nennen 23 ihre Kosten (gezählt am 2026-12-15). Eine Summe nur aus gemeldeten Kosten wäre falsch.
- oxolotl berechnet die Kosten eines Schritts aus seinen Tokens und einem Preis je Modell. Gemeldete und berechnete Kosten bleiben unterscheidbar.
- Cache-Lesen und Cache-Schreiben haben eigene Preise, deshalb trennt `project-stats/010-cache-split` sie im Bericht. Ältere Berichte kennen nur die Summe.
- Offen: wo die Preise stehen und wer sie aktuell hält, und ob ein Agent Cache-Schreiben nach Lebensdauer berechnet.
