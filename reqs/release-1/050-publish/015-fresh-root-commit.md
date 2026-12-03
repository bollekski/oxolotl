---
type: story
blocked_by: [release-1/050-publish/0085-axolotl-flow, release-1/050-publish/005-settings-json, release-1/050-publish/010-license-readme]
skill: mattpocock-skills:wizard
review: required
built: ad078ca9d4ef43365c74c171446d81add01095b5
verified: 5e34fc772be91857901d2219d09eb934d562c735 review
---
# Frischer Root-Commit vor der Veröffentlichung

## Goal
Der Verlauf von `main` besteht aus einem einzigen Root-Commit mit dem letzten Stand, lokal und auf GitHub, sodass frühere Commits mit privaten Notizen von keiner Ref mehr erreichbar sind.

## Context
Changes: keine Dateien, nur Refs: `main` lokal und auf `origin`

- Entscheidung des Nutzers (2026-11-25): Vor der Veröffentlichung ersetzt ein frischer Root-Commit den Verlauf. Nachricht: `oxolotl`
- Am 2026-11-25 lag schon einmal ein Root-Commit auf `main` (`f6ef5d5`), gepusht wurde er nicht. Danach folgten Bugfixes darauf. Diese Story wiederholt den Schnitt mit dem Stand direkt vor `020-public-repo`.
- Ablauf: `git commit-tree HEAD^{tree} -m <Nachricht>`, dann `git update-ref refs/heads/main <neuer Commit>`. Vorher sichert ein lokaler Branch den alten Verlauf. `pre-root-backup` vom 2026-11-25 kann diese Sicherung sein.
- Der Force-Push auf `origin` (`bollekski/oxolotl`, persönlicher Account, privat) überschreibt den Verlauf dort. Er läuft erst nach Freigabe des Nutzers. Andere Branches, Tags und offene Worktrees auf altem Verlauf entfernt man vorher, oder der Nutzer gibt sie auf.
- Nachtrag 2026-12-02 (Sicherheitsaudit, F13): Der Root-Commit übernimmt den Baum. Vorher entfernen oder neutral fassen: ein Todo zur früheren Umbenennung (alte Namen, private Pfade), das private Test-Repo in `reqs/release-1/070-issue-tracker/040-acceptance.md`, die früheren Projektnamen in `reqs/release-1/090-onboarding-feedback.md`. Der Nutzer entscheidet, ob sein Vorname als Verifier stehen bleibt (`verified:`-Zeilen in `reqs/`). Untrackte Dateien wie `.oxolotl/pipelines/cheaper-oai-coordinator.json` kommen nur bewusst hinein.
- Entscheidung des Nutzers (2026-12-03): Das Todo zur früheren Umbenennung fällt weg; das Test-Repo heißt „a private test repository“, in 090, 030 und dieser Story stehen „frühere Projektnamen“ statt der Namen. `orchestration` (Befehl von Orca) ist als öffentlich freigegeben. Der Vorname `micha` bleibt in den `verified:`-Zeilen. `refs/stash` wird als Patch außerhalb des Repos gesichert und danach verworfen. Die offene Änderung an `reqs/release-1/050-publish.md` kommt vorher in den Verlauf und damit in den Root-Commit. Kriterium 2 gilt direkt nach dem Schnitt; spätere Commits auf der neuen Wurzel sind erlaubt. Der Builder führt die Schritte selbst aus, hält vor dem Force-Push an und pusht erst nach der Abnahme des Nutzers; der Sicherungsbranch bleibt bis zur Abnahme.
- Entscheidung des Nutzers bei der Abnahme (2026-12-03): Der alte Slogan fällt aus dem Inhalt (`package.json`, `orca-plugin.json`, `010-license-readme`) und aus der Nachricht des Root-Commits; sie lautet genau `oxolotl`.
- GitHub kann Commits ohne Ref noch eine Zeit lang über ihren SHA ausliefern. Solange das Repo privat ist, sieht sie niemand. Soll nichts davon übrig bleiben, legt der Nutzer das Repo neu an, statt zu pushen.

## Acceptance criteria
- [x] `git grep -niE` nach den früheren Projektnamen und privaten Pfaden findet im Baum nur, was der Nutzer als öffentlich freigegeben hat
  - evidence: Review 2026-12-03: git grep -niE over the earlier project names, orchestra and ~/projects in root e80bf1d and in HEAD finds only `orchestration` (approved as public)
- [x] `git rev-list --count main` und `git rev-list --count origin/main` geben je 1 aus
  - evidence: Review 2026-12-03: origin/main count 1; main counts 3 = root e80bf1d plus two record commits, allowed by the user decision that criterion 2 holds directly after the cut; git rev-list --max-parents=0 HEAD = e80bf1d
- [x] `git diff <Stand vorher> main` ist leer
  - evidence: Review 2026-12-03: 9f64727^{tree} and e80bf1d both carry tree 97a68fd, git diff 9f64727 e80bf1d is empty
- [x] `git ls-remote origin` nennt nur Refs auf den Root-Commit
  - evidence: Review 2026-12-03: git ls-remote origin lists only HEAD and refs/heads/main on e80bf1d
- [x] Der Nutzer hat den Stand abgenommen, und der lokale Sicherungsbranch ist gelöscht
  - evidence: Review 2026-12-03: git for-each-ref shows only refs/heads/main and origin refs, no backup branch, no stash, one worktree
- [x] `npm run verify` läuft grün
  - evidence: Review 2026-12-03: npm run verify exit 0, 90 files, 1125 tests passed
