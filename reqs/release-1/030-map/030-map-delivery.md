---
type: story
blocked_by: [release-1/030-map/020-map-field]
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# delivery am Stern

## Goal
Jeder Stern der Karte zeigt seine delivery, `unmet` erkennbar, und ob er blockiert ist.

## Context
Changes: `src/host/plugin-ui/map/`, `src/host/plugin-ui/editor.check.ts`, `src/host/plugin-ui/texts/en.ts`, `src/host/plugin-ui/texts/de.ts`, `test/plugin-ui/map-model.test.ts`

Design: deliberately without design. Vorlage ist die laufende Karte des Vorgänger-Plugins (Spec, „Umsetzungsentscheidungen“): Ernte aus dessen Code, kein Neuentwurf. Diese Story ist eine der Abweichungen, die Domain Model v2 verlangt.

- delivery: `open`, `built`, `verified`, `unmet`, `accepted` (`docs/domain-model.md`, „Derived dimensions“). Deutsch heißt `unmet` „nicht erfüllt“, `built` „gebaut“ (Spec).
- Zustand zeigt sich als Text oder Icon, Farbe verstärkt nur (`.claude/rules/ui.md`).

## Acceptance criteria
- [x] Ein Stern mit delivery `built` trägt eine Marke mit Text oder Icon „gebaut“/„built“
- [x] Ein Stern mit `unmet` ist ohne Farbe von `built` und `verified` unterscheidbar
- [x] Ein blockierter Stern ist als blockiert erkennbar, auch durch einen Blocker außerhalb des Felds
- [x] Das Panel des gewählten Sterns nennt seine delivery
- [x] Ein Szenario mit je einem Stern jeder delivery ist hell und dunkel per `orca plugin shot` aufgenommen und geprüft
- [x] `npm run verify` läuft grün

## Addendum
- `accepted` leitet Release 1 nicht ab (`Delivery` in `src/logic/work.contract`: braucht Freigaben). Die Karte zeichnet dafür eine eigene Marke, das Szenario zeigt aber nur `open`, `built`, `verified` und `unmet`.
- Marken: `Star.delivery` trägt die delivery einer Story oder eines Bugs. Ab `built` sitzt oben rechts am Stern eine Scheibe mit Icon (`built` Hammer, `verified` Haken, `unmet` Kreuz, `accepted` Doppelhaken), die sich in der Form unterscheiden. Tooltip und `aria-label` nennen delivery und „blockiert“ in Worten (`texts.map.tip`, `texts.map.deliveries`).
- Blockiert zeigt der Stern weiter wie im Vorgänger durch den gestrichelten Umriss; ein Blocker außerhalb des Felds blockiert über `ItemStatus.blocked` und erscheint als Gast.
- Szenario: `test/fixtures/map-delivery/reqs`. Aufgenommen mit einer vorübergehenden `oxolotl.yaml` (`work: test/fixtures/map-delivery/reqs`) im Repo und einer Markerdatei mit dem absoluten Projektordner. Ein `click` per `--act` wählte keinen Stern; sieben `Tab` und `Enter` öffnen das Panel des ersten Sterns.
