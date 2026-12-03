---
type: story
blocked_by: [release-1/050-publish/0085-axolotl-flow, release-1/050-publish/015-fresh-root-commit, release-1/070-issue-tracker/bugs/060-untrusted-issues]
built: b4fbf7a6811eb705e8207514e3ae17ac4a7439fb
verified: b4fbf7a6811eb705e8207514e3ae17ac4a7439fb micha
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
- [x] Eine Suche über den ganzen Verlauf findet keine Zugangsdaten und keine der ausgeschlossenen Dateien
  - evidence: git log --all über 12 Commits: git check-ignore --no-index findet keinen Pfad aus .gitignore oder .git/info/exclude; grep nach Token-Mustern (ghp_, github_pat_, npm_, sk-, AKIA, xox, PRIVATE KEY, _authToken) findet 0 Treffer
- [x] Das Repo ist ohne Anmeldung auf GitHub lesbar
  - evidence: ohne Anmeldung: api.github.com/repos/bollekski/oxolotl antwortet 200, raw.githubusercontent.com …/main/README.md antwortet 200
- [x] `package.json` nennt `repository`, `homepage` und `bugs`
  - evidence: package.json: repository git+https://github.com/bollekski/oxolotl.git, homepage …#readme, bugs …/issues
- [x] `npm run verify` läuft grün
  - n/a: Nutzer hat npm run verify erlassen; die Änderung betrifft nur Metadaten in package.json (biome check package.json grün)
