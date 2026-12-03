---
type: story
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Regelwerk für die Oberfläche

## Goal
Jede Session, die Oberfläche von oxolotl baut, bekommt die UI-Regeln geladen und weiß, wie Entwürfe entstehen.

## Context
Changes: `.claude/rules/ui.md`, `docs/adr/0016-ui-design-drafts.md`

Entscheidung des Nutzers: Das Regelwerk wird geerntet aus der UI-Regel `oberflaeche.md` des
Vorgängers: Texte in Modulen mit en als Quelle und de mit
gleichen Schlüsseln, vier Zustände je Ansicht (laden, leer, Fehler, Inhalt), Farben aus Orcas
Theme-Variablen, Tastatur nach WCAG 2.2 AA, Bildkontrolle jeder geänderten Ansicht hell und
dunkel. Übernimm, was für oxolotl gilt, und lass Pfade und Namen des Vorgängers weg.

- `paths:` der Regel zeigt auf den künftigen UI-Code unter `src/host/plugin-ui/`.
- Teil der Story: prüfen, wie weit Entwürfe als Artboards über Claude Artifacts entstehen. Der
  Nutzer schätzt so entstandene Entwürfe. Das Ergebnis ist ein ADR mit den Optionen. Wo der
  Werkzeug-Ablauf eine Frage offen lässt (wer lädt Entwürfe, wie liest eine headless Session
  sie), stell sie dem Nutzer, bevor du das ADR schreibst.
- Das Kommando, mit dem Bilder einer Ansicht entstehen, prüfst du an Orcas CLI und nennst es in
  der Regel; gibt es keins, nenn das dem Nutzer.

## Acceptance criteria
- [x] `.claude/rules/ui.md` trägt `paths:` auf `src/host/plugin-ui/**` und die Regeln zu Texten, Zuständen, Theme, Tastatur und Bildkontrolle
- [x] Die Regel nennt kein anderes Repo und keinen Pfad außerhalb dieses Repos
- [x] Ein ADR legt fest, ob und wie Entwürfe als Artboards über Claude Artifacts entstehen, mit verworfenen Optionen
- [x] Der Nutzer hat das ADR abgenommen
- [x] `npm run verify` läuft grün

## Addendum

- Drafts need a second rule: a design round reads `reqs/`, not `src/host/plugin-ui/`, so
  `.claude/rules/ui.md` would never load there. `.claude/rules/ui-drafts.md` (`paths: reqs/**/*.md`)
  carries the Design line, the prototype and the end of a design round.
- The user decided to commit draft copies: an untracked copy never reaches a factory worktree.
  They are committed where `/req design-pull` writes them, `.loops/design/<story-id>/`; a move to
  `docs/designs/` was dropped because the tool cannot write there.
