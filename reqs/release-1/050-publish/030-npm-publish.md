---
type: story
blocked_by: [release-1/050-publish/0085-axolotl-flow, release-1/070-issue-tracker, release-1/080-setup, release-1/085-size-scale, release-1/087-project-stages]
skill: mattpocock-skills:wizard
review: required
built: 8fc4533fdbff1ae9fa919d7a46d61fe5dbb6a842
verified: 5975443a2d5c3bb6c04d20863102fba63fc0ebd3 review
---
# Paket auf npm veröffentlichen

## Goal
`npm install -g oxolotl` installiert die CLI samt Plugin und den Skills, mit denen sie getestet wurde.

## Context
Changes: `package.json`, `.npmignore`

- Nachtrag 2026-11-25: Das Paket ist optional, für die CLI im eigenen Terminal, den Skill und den Read-Hook. Das Plugin braucht es nicht (Spec des Features).
- ADR-0001: CLI, Plugin und Skills gehen zusammen aus; das Paket trägt die getesteten Skills.
- Handarbeit des Nutzers: npm-Konto, Anmeldung, `npm publish`. Der Wizard führt ihn.
- `npm pack --dry-run` zeigt vorher den Inhalt.
- Nachtrag 2026-12-02 (Sicherheitsaudit, F7): `dist/` enthielt 16 Dateien ohne Quelle, darunter einen früheren Projektnamen, weil kein Skript vor dem Packen neu baut. `package.json` braucht ein `prepack`, das `dist/` löscht und neu baut. `"private": true` fällt erst beim Publish.

## Acceptance criteria
- [x] `npm pack --dry-run` listet Einstieg der CLI, Plugin und Skills und keine Tests und Fixtures
  - evidence: Review: npm pack --dry-run lists dist/host/cli/main.js, orca-plugin.json, src/host/plugin-worker/main.ts, build/editor.ts and all 13 skills; no path under test/ or with fixture; test/package/pack.test.ts passes in npm run verify (1133 tests green)
- [x] Jede Datei unter `dist/` im Paket hat eine Quelle unter `src/`; ein `prepack` baut `dist/` frisch
  - evidence: Review: prepack runs npm run build, which deletes dist/ and build/ first; packed dist/ has 226 .js files, each with a .ts under src/ (pack.test.ts)
- [x] `npm view oxolotl version` nennt die veröffentlichte Version
  - evidence: Review: npm view oxolotl version prints 0.1.0
- [x] Nach `npm install -g oxolotl` in einer frischen Umgebung läuft `oxo --version`
  - evidence: Review: npm install -g oxolotl@0.1.0 into an empty prefix and cache, then oxo --version prints 0.1.0; bin has oxo and oxo-read-hook-claude-code
