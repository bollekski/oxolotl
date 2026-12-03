---
type: story
blocked_by: [release-1/050-publish/0085-axolotl-flow, release-1/050-publish/015-fresh-root-commit, release-1/070-issue-tracker/bugs/060-untrusted-issues]
skill: mattpocock-skills:wizard
---
# Repo öffentlich machen

## Goal
Das Repo ist öffentlich auf GitHub, ohne Geheimnisse und ohne private Arbeitsdateien.

## Context
Changes: `.gitignore`, `package.json`

- Handarbeit des Nutzers: Repo anlegen oder sichtbar schalten. Der Wizard führt ihn.
- Vorher: Verlauf auf Geheimnisse und private Dateien prüfen (`.gitignore` schließt schon
  Auftrags- und Review-Dateien aus).
- `repository`, `homepage`, `bugs` in `package.json` zeigen auf das Repo.

## Acceptance criteria
- [ ] Eine Suche über den ganzen Verlauf findet keine Zugangsdaten und keine der ausgeschlossenen Dateien
- [ ] Das Repo ist ohne Anmeldung auf GitHub lesbar
- [ ] `package.json` nennt `repository`, `homepage` und `bugs`
- [ ] `npm run verify` läuft grün
