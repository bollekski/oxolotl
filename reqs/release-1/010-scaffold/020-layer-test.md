---
type: story
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Architektur-Test für Schichten und Seitenreferenzen

## Goal
`npm run verify` schlägt fehl, sobald eine Referenz die Schichten aus ADR-0008 verletzt.

## Context
Changes: `test/architecture/layers.test.ts`, `test/architecture/imports.ts`, `test/architecture/fixtures/`, `vitest.config.ts`

Alle Dateien sind neu außer `vitest.config.ts`.

- Regeln aus ADR-0008 und dem Skill `cocos`, Abschnitt „Schichten“: Referenz nur abwärts
  (Host, Logic, Data) oder zu CrossCutting; eine Implementierung importiert nur eine
  Kompositionswurzel im Host (`src/host/cli/main.ts`, später der Plugin-Worker); Import einer
  fremden Einheit nur über ihren Ordner (`index.ts`); ein Contract oder Model importiert kein
  Paket und kein `node:`-Modul.
- Seitenreferenzen (zwischen Komponenten derselben Schicht) sind in jeder Schicht erlaubt,
  solange sie keinen Zyklus bilden: `a` auf `b` und `b` auf `a` ist verboten, ebenso ein
  längerer Ring. Für die Zyklusprüfung zählt die Komponente, Contract und Implementierung
  zusammen. Der Test nennt die Regel mit dem Grund aus ADR-0008, Abschnitt „Side references“.
- `cocos-ts` prüft Ähnliches, Beitragende haben es aber nicht; dieser Test ist das Gate im
  Repo.

## Acceptance criteria
- [x] Je verbotener Fall gibt es eine Fixture, an der der Test rot wird: Referenz aufwärts, Implementierung außerhalb einer Kompositionswurzel, Import an `index.ts` vorbei, Paket im Contract, gegenseitige Seitenreferenz, Ring aus drei Seitenreferenzen
- [x] Die Fixtures mit `pipeline` auf `work.contract` und `runner.contract` und eine Seitenreferenz in Data laufen grün
- [x] Der Test nennt die Regel für Seitenreferenzen mit Grund
- [x] Die Meldung zu einem Zyklus nennt alle Komponenten des Rings
- [x] Jede Meldung nennt Datei, Import und erlaubte Form
- [x] `npm run verify` läuft grün
