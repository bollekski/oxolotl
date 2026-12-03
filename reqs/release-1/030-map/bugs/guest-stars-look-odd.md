---
type: bug
built: 23527c6ba8200af40f054cab529ff3a29f08b509
disposition: needs-info
---
# Gaststerne sehen komisch aus

## Observed
Gaststerne sehen komisch aus und müssen überarbeitet werden.

## Expected
Überarbeitete Gaststerne. Offen: Was genau stört, und wie sollen sie aussehen?

## Context
Gaststerne: `guest` in `src/host/plugin-ui/map/model.ts`, Zeichnung in `svg.ts` (`guestHalo`, `guestDash`, `guestCore`) und `css.ts` (`.k-guest`).

## Acceptance criteria
- [ ] Die Gaststerne auf der Karte zeigen das Erwartete.
- [ ] Ein Regressionstest unter `test/plugin-ui/` war vor dem Fix rot.
- [ ] `npm run verify` läuft grün.
