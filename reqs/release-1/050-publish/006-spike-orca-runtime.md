---
type: story
built: e00281aac9e9e982112c08488c78041562e97c68
---
# Messen: CLI des Plugins mit Orcas Laufzeit

## Goal
`docs/orca-facts.md` sagt, ob ein Agent im Terminal von Orca die CLI aus dem Plugin-Ordner mit Orcas eigener Laufzeit ausführen kann, wo ein installiertes Plugin liegt und wie ein Nutzer den Editor ohne Markerdatei öffnet.

## Context
Changes: `docs/orca-facts.md`

- Entscheidung des Nutzers (2026-11-25): Die Installation aus dem Katalog genügt. Node, npm und ein Skill sind nicht nötig (Nachtrag in der Spec des Features). Diese Messung trägt die Stories `007` bis `009`.
- Vorab gemessen am 2026-11-25 in einer Shell, nicht in einem Orca-Terminal: `ELECTRON_RUN_AS_NODE=1 /opt/Orca/orca-ide -e 'console.log(process.version, process.features.typescript)'` gibt `v24.22.1 strip` aus. Zu klären bleibt, welches Binary `process.execPath` im Worker ist (`docs/orca-facts.md`, „Plugin worker“).
- `node src/host/cli/main.ts` scheitert heute mit `ERR_MODULE_NOT_FOUND`, weil die Imports auf `./x.js` zeigen. Für die Messung genügt eine Wegwerf-Datei `.ts`.
- Die drei Fragen:
  1. Läuft `ELECTRON_RUN_AS_NODE=1 <Binary> <datei>.ts` im Terminal eines Agenten, den Orca startet, auch im Worktree eines Runs?
  2. In welchem Ordner liegt ein aus Git installiertes Plugin? Liegen die `.ts`-Dateien dort wie im Repo, und wie findet der Worker den Ordner?
  3. Wie öffnet ein Nutzer den Editor ohne vorhandene Markerdatei: per Klick auf den Statusleisten-Eintrag, per Befehl, oder per `editor.open`, nachdem der Worker die Datei angelegt hat?
- Gemessen wird nur unter Linux. Jeder Eintrag nennt die Orca-Version und das Datum, wie die übrigen.

## Acceptance criteria
- [x] `docs/orca-facts.md` sagt mit Version und Datum, ob ein Befehl im Terminal eines Agenten eine `.ts`-Datei mit Orcas Laufzeit ausführt, und nennt den Befehl
- [x] Es nennt den Ordner eines aus Git installierten Plugins und wie der Worker ihn findet
- [x] Es nennt den Weg, auf dem ein Plugin den Editor ohne vorhandene Markerdatei öffnen lässt, oder dass Orca keinen bietet
- [x] macOS und Windows stehen unter „Not measured“
- [x] `npm run verify` läuft grün
