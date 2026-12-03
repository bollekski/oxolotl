---
type: story
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Messen: Lauf auf gekoppeltem orca serve bei geschlossener App

## Goal
`docs/orca-facts.md` sagt, ob ein Run auf einem gekoppelten `orca serve` weiterläuft, während die lokale Orca-App geschlossen ist.

## Context
Changes: `docs/orca-facts.md`, `docs/adr/0006-orca-coordinator-runs-every-run.md`

- ADR-0006, Abschnitt „Consequences“: offenes Risiko, bis ein Spike es beantwortet; bis dahin
  brauchen lange Läufe die lokale App. Das Review des Auftrags nennt es ein Architektur-Gate:
  Davon hängt ab, ob Orca der Runner für Agents auf Servern im LAN und auf einem VPS sein kann.
- `docs/orca-facts.md`, Abschnitt „Not measured“: „Whether a run continues on a coupled `orca
  serve` while the local app is closed“ und „Whether a terminal or a Run survives a restart of
  Orca“.
- Gemessen wird auf einem per SSH erreichbaren Server des Nutzers mit `orca serve`. Ob einer
  eingerichtet und mit dem lokalen Orca gekoppelt ist, fragst du den Nutzer zuerst.
- Miss mit einem Wegwerf-Run (Coordinator und zwei Tasks), nicht mit oxolotl selbst.
- Jeder Eintrag nennt Orca-Version und Datum, wie die übrigen.

## Acceptance criteria
- [x] `docs/orca-facts.md` sagt mit Version und Datum, ob Coordinator und Worker eines Runs auf dem gekoppelten Server weiterarbeiten, während die lokale App geschlossen ist
- [x] Es sagt, ob der Nutzer den Run nach dem Wiederöffnen der App weiter verfolgen kann
- [x] Beide Punkte verschwinden aus „Not measured“
- [x] ADR-0006 nennt das Ergebnis in „Consequences“, oder ein neues ADR ersetzt es, falls Orca als Runner damit ausscheidet
- [x] `npm run verify` läuft grün
