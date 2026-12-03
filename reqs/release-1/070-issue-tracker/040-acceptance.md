---
type: story
disposition: ready-for-human
blocked_by: [release-1/070-issue-tracker/020-write-issues, release-1/070-issue-tracker/030-map-refresh]
built: 57d7b9963499cc780bcb0ab0209fe3e467b64409
verified: 57d7b9963499cc780bcb0ab0209fe3e467b64409 micha
---
# Abnahme des Issue-Trackers in einem Wegwerf-Repo

## Goal
Der Nutzer prüft die Abnahme des Features `release-1/070-issue-tracker` gegen echtes GitHub in einem privaten Wegwerf-Repo.

## Context
Alle Stories davor testen offline gegen einen gefälschten Transport; Läufe fassen kein echtes GitHub an (Entscheidung des Nutzers, 2026-11-30). Der Nutzer legt das Repo an, trägt `"work": {"tracker": "github"}` in `.oxolotl/oxolotl.json` ein und meldet sich mit `gh auth login` an.

## Acceptance criteria
- [x] Mit GitHub als Backend legt `/shape` ein Epic mit Feature und Stories an; sie erscheinen in GitHub als Sub-issues mit Typ.
  - evidence: 2026-12-02, a private test repository: /shape legte #1 Epic, #2 Feature, #3-#5 Stories an; gh api: #1 sub_issues [2], #2 sub_issues [3,4,5]; #2 Typ Feature, Epic und Story als Label (Org kennt nur Task/Bug/Feature); #4 und #5 blocked_by [3]; Faktenblock mit disposition im Body. oxo next zeigt nur #3.
- [x] `oxo status`, `oxo next` und die Karte in Orca zeigen diese Einträge; eine Änderung in GitHub erscheint nach dem gewählten Intervall in der Karte.
  - evidence: 2026-12-02, a private test repository: oxo status zeigt #1-#5 mit Blockern, oxo next nur #3; Karte in Orca zeigt sie. Titel von #4 per gh geändert: mit Neu laden sofort sichtbar, ohne Zutun innerhalb von 30 s (Nutzer beobachtet).
- [x] Ein Lauf baut eine Story; danach ist ihr Issue mit „completed“ geschlossen.
  - evidence: 2026-12-02, a private test repository: Lauf von Hand nachgestellt (Haiku-Session, kein Orca-Lauf): Code für #3 in 74bb41f, oxo built '#3' schloss Issue #3 sofort mit state_reason completed (closed_at 2026-12-02T15:07:56Z); oxo next zeigt danach #4 und #5.
- [x] Im Modus PR bleibt das Issue nach dem Lauf offen und schließt beim Merge eines PRs mit `Closes #<n>`.
  - evidence: 2026-12-02, a private test repository mit work.close pr: Haiku-Session baute #4 (406c601) und rief oxo built '#4'; Issue blieb offen bis zum Merge von PR #6 (Body "Closes #4", merged 15:42:54Z) und wurde danach von GitHub mit state_reason completed geschlossen (closed_at 15:42:57Z). Die Ausgabe von oxo status --to-close stammt aus der Haiku-Session, nicht selbst gesehen.
