---
type: story
blocked_by: [release-1/050-publish/0085-axolotl-flow, release-1/050-publish/008-runs-call-plugin-cli, release-1/050-publish/009-open-project]
review: required
built: 9e74a070e3ac6111caf22d5fbe399d8cbe2b63cd
verified: e957ee80ce2f49c953f45435d72b23688ec5c41c review
---
# Lizenz und README

## Goal
Wer das Repo findet, weiß, was oxolotl ist, wie man es installiert und einen ersten Lauf startet, und unter welcher Lizenz.

## Context
Changes: `LICENSE`, `README.md`, `package.json`

Entscheidung des Nutzers: MIT. Inhalt des README aus `north-star.md` (Zweck), Epic `release-1` (Umfang)
und der CLI (`oxo --help`). Code und Doku sind englisch (`north-star.md`).

Nachtrag 2026-11-25: `README.md` existiert schon mit Logo (`docs/brand/logo.png`) und dem Zweck aus `north-star.md`. Die Story ergänzt Installation, Plugin, `oxolotl.yaml`,
ersten Lauf und Lizenz und behält den Kopf.

Nachtrag 2026-12-02 (Sicherheitsaudit, F4): Agenten eines Runs laufen mit allen Rechten des Nutzers (Dateisystem, Netz, `gh auth token`, `git push`); oxolotl schränkt sie nicht ein. Das README sagt das.

Nachtrag 2026-11-25 (2): Die Installation aus Orcas Katalog ist der einzige nötige Schritt, die CLI per npm ist optional (Spec des Features). Die Einstellungen heißen nach `005-settings-json` `.oxolotl/oxolotl.json`.

## Acceptance criteria
- [x] `LICENSE` trägt den MIT-Text mit Jahr und Inhaber, `package.json` `license: MIT`
  - evidence: Review: `LICENSE` is the MIT text with `Copyright (c) 2026 bollekski`; `package.json` line 6 has `"license": "MIT"`.
- [x] Das README nennt Zweck, Installation aus Orcas Katalog als einzigen nötigen Schritt, die CLI per npm als Option, `.oxolotl/oxolotl.json` als optionale Einstellung und einen ersten Lauf
  - evidence: Review: `README.md` keeps logo and purpose, names the Orca catalog install as the only step, `npm install -g oxolotl` as optional, `.oxolotl/oxolotl.json` as never-required settings and a first run whose labels (`Start setup`, `Start`, `Run`, `Start run`) match `src/host/plugin-ui/texts/en.ts`; linked `docs/terminal.md`, `CONTRIBUTING.md`, `docs/brand/logo.jpeg` exist.
- [x] Das README sagt, dass Agenten eines Runs mit den Rechten des Nutzers laufen
  - evidence: Review: `README.md` section Security says the agents of a run work with the user's rights and oxolotl does not restrict them.
- [x] Jeder Befehl im README läuft wie geschrieben
  - evidence: Review: `oxo --help` exits 0 (CLI of this checkout on Orca's runtime); `gh auth login --help` exits 0; `npm install -g oxolotl` is deferred to `030-npm-publish` by the user's decision of 2026-12-03.
- [x] `npm run verify` läuft grün
  - evidence: Review: `npm run verify` green: build:editor, tsc, biome (433 files) clean, vitest 90 files / 1125 tests passed.

## Nachtrag

Entscheidung des Nutzers (2026-12-03): Das README beschreibt den Stand nach der Veröffentlichung: Installation aus Orcas Katalog als einziger nötiger Schritt, die CLI per npm optional, danach der erste Lauf. Kriterium 4 belegen die Befehle, die heute laufen. `npm install -g oxolotl` gilt erst mit `030-npm-publish` als geprüft und wird hier nicht als gelaufen ausgegeben. Inhaber in `LICENSE`: `bollekski`.
