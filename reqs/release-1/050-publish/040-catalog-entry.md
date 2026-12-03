---
type: story
blocked_by: [release-1/050-publish/0085-axolotl-flow, release-1/050-publish/005-settings-json, release-1/050-publish/008-runs-call-plugin-cli, release-1/050-publish/009-open-project, release-1/070-issue-tracker, release-1/080-setup, release-1/085-size-scale, release-1/087-project-stages]
skill: mattpocock-skills:wizard
review: required
built: 48ffb5085da960b17194b3c0f2354ee74844bde8
---
# Eintrag in Orcas Community-Katalog

## Goal
Orcas Community-Katalog führt oxolotl, und ein Nutzer installiert das Plugin von dort.

## Context
Changes: `orca-plugin.json`, `README.md`

- `north-star.md`: früher Eintrag im Katalog, damit Beitragende das Projekt finden.
- Name `oxolotl` (Entscheidung des Nutzers, 2026-11-25), am selben Tag frei auf GitHub, npm und im Katalog. Auf npm hält ein Platzhalter `oxolotl@0.0.1` den Namen.
- Publisher ist der persönliche GitHub-Account `bollekski`, das Repo `bollekski/oxolotl` (Entscheidung des Nutzers, 2026-11-26; ersetzt die Organisation vom 2026-11-25). Orca setzt die Plugin-id aus dem Repo-Besitzer: `bollekski.oxolotl`. Ein späterer Umzug des Repos hält neue Versionen im Katalog an, bis Stably zustimmt.
- Der Katalog ist das Repo `stablyai/orca-community-plugins`. Er listet ein Repo mit dem Topic `orca-plugin` und einem Versions-Tag, wenn Orcas Validator das Manifest annimmt; er schließt Forks, archivierte Repos, Binärdateien und Repos ohne Lizenz aus. Der Wizard führt den Nutzer.
- Nachtrag 2026-12-02: Orca lädt den Editor aus dem Bündel `build/editor.ts`, das `npm run build:editor` baut; `.gitignore` schließt `build/` aus, damit Runs beim Merge nicht über das Bündel stolpern. Ein Plugin aus Git findet den Editor nur, wenn der Commit des Versions-Tags das Bündel trägt (`docs/orca-facts.md`, „Panels“).

## Acceptance criteria
- [x] Der Name ist im Katalog noch frei, oder der Nutzer hat über einen neuen entschieden
  - evidence: 2026-12-03: identities.json, status.json and releases.lock.json of stablyai/orca-community-plugins name no plugin oxolotl; the catalog derives the id from the repo owner, so bollekski.oxolotl is free
- [ ] Die Einreichung ist angenommen und der Eintrag sichtbar
- [ ] Der Commit des Versions-Tags trägt `build/editor.ts`, gebaut aus den Quellen dieses Commits
- [ ] Aus dem Katalog installiert, öffnet das Plugin in Orca den Editor der Karte
- [ ] Auf einem Rechner ohne Node und npm bringt ein Run aus dem frisch installierten Plugin eine Story bis `verified`
