---
type: story
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# CLI-Texte auf Deutsch

## Goal
Die CLI spricht mit Menschen auf Deutsch oder Englisch, je nach Umgebung des Nutzers.

## Context
Changes: `src/host/cli/texts/en.ts`, `src/host/cli/texts/de.ts`, `src/host/cli/texts/index.ts`, `src/host/cli/status.ts`, `src/host/cli/next.ts`, `src/host/cli/check.ts`, `src/host/cli/mark.ts`, `test/cli/texts.test.ts`

- Entscheidung des Nutzers: en ist die Quelle, de hat dieselben Schlüssel.
- Die `--json`-Ausgabe bleibt sprachneutral: Schlüssel und Enum-Werte englisch (Domain Model,
  „Keys are English“).
- Die Sprache folgt der Umgebung (`LC_ALL`, `LC_MESSAGES`, `LANG`), Rückfall en.

## Acceptance criteria
- [x] Mit `LANG=de_DE.UTF-8` erscheinen die Texte von `status`, `next`, `check`, `built` und `verified` auf Deutsch
- [x] Ohne passende Sprache erscheinen sie auf Englisch
- [x] Ein Test schlägt fehl, wenn de einen Schlüssel von en nicht hat
- [x] Die `--json`-Ausgabe ist in beiden Sprachen gleich
- [x] `npm run verify` läuft grün
